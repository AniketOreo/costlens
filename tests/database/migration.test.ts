import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs the real migration in an in-process Postgres. It has one connection, so
// these tests check the rules, not behaviour under parallel load.
let db: PGlite;

const rows = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const one = async <T>(sql: string, params: unknown[] = []) => (await rows<T>(sql, params))[0];

const PUBLIC_ID = "abcdefghijklmnop";
const saveLead = (email: string, intent: string, company: string | null = null) =>
  one<{ id: string | null }>("select save_lead($1, $2, $3, $4) as id", [PUBLIC_ID, email, intent, company]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
  `);
  await db.exec(await readFile("supabase/migrations/20261220000000_init.sql", "utf8"));
  await db.exec("set role service_role");
  await db.query(
    `insert into reports (public_id, idempotency_key, input, result, engine_version, catalog_version,
                          model_ids, current_monthly_usd, optimised_monthly_usd)
     values ($1, gen_random_uuid(), '{"lines":[]}', '{}', '1', '2026-12-20', '{a}', 4000, 884.91)`,
    [PUBLIC_ID],
  );
}, 60_000);

afterAll(() => db.close());

describe("rate limit", () => {
  it("allows the limit, then blocks with a wait time", async () => {
    const results = [];
    for (let i = 0; i < 6; i++) {
      results.push(
        await one<{ allowed: boolean; retry_after_seconds: number }>(
          "select * from check_rate_limit('intake', 'visitor', 5, 86400)",
        ),
      );
    }
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, true, true, false]);
    expect(results[5].retry_after_seconds).toBeGreaterThan(0);
  });
});

describe("daily LLM spend cap", () => {
  const reserve = async () =>
    (await one<{ id: string | null }>("select reserve_llm_budget(0.0025, 0.01) as id")).id;
  const spent = async () => Number((await one<{ s: string }>("select spend_usd s from llm_daily_spend")).s);

  it("refuses the call that would pass the cap, then frees budget once real costs are known", async () => {
    const ids = [await reserve(), await reserve(), await reserve(), await reserve()];
    expect(ids.every(Boolean)).toBe(true);
    expect(await reserve()).toBeNull();
    expect(await spent()).toBeCloseTo(0.01, 6);

    const settle = () =>
      one<{ ok: boolean }>("select settle_llm_call($1, 'ok', 0, 3300, 600, 900) as ok", [ids[0]]);
    expect((await settle()).ok).toBe(true);
    expect((await settle()).ok).toBe(false);
    expect(await spent()).toBeCloseTo(0.0075, 6);
    expect(await reserve()).not.toBeNull();
  });
});

describe("leads and email", () => {
  it("queues one email per report and purpose, and keeps the first company given", async () => {
    const first = await saveLead(" A@Example.com ", "save", "Acme");
    expect(first.id).not.toBeNull();
    expect((await saveLead("a@example.com", "save", "Someone else")).id).toBeNull();
    expect(await rows("select email, company from leads")).toEqual([
      { email: "a@example.com", company: "Acme" },
    ]);
  });

  it("saves nothing when the request is invalid", async () => {
    await expect(saveLead("new@example.com", "spam")).rejects.toThrow();
    expect(await rows("select 1 from leads where email = 'new@example.com'")).toEqual([]);
  });

  it("never hands the same email out twice and respects the daily limit", async () => {
    expect(await rows("select * from claim_emails(10, 0)")).toEqual([]);
    expect(await rows("select * from claim_emails(10, 80)")).toHaveLength(1);
    expect(await rows("select * from claim_emails(10, 80)")).toEqual([]);
  });
});

describe("browser access", () => {
  it("gives public roles no access to tables or functions", async () => {
    const tables = await rows<{ name: string }>(
      "select tablename as name from pg_tables where schemaname = 'public'",
    );
    expect(tables).toHaveLength(8);
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`reset role; set role ${role}`);
      for (const { name } of tables) {
        await expect(db.query(`select * from ${name}`)).rejects.toThrow(/permission denied/);
      }
      await expect(saveLead("x@example.com", "save")).rejects.toThrow(/permission denied/);
    }
    await db.exec("reset role; set role service_role");
  });
});
