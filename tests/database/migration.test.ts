import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { reportRow } from "@/lib/reports/server-handler";
import { EXAMPLE_LINE } from "@/lib/workload/example";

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

describe("reports", () => {
  const KEY = randomUUID();
  const insert = (row: Record<string, unknown>) => {
    const columns = Object.keys(row);
    const values = Object.values(row).map((value) =>
      value && typeof value === "object" && !Array.isArray(value) ? JSON.stringify(value) : value,
    );
    return db.query(`insert into reports (${columns}) values (${columns.map((_, i) => `$${i + 1}`)})`, values);
  };

  it("accepts the row the app builds, once per idempotency key", async () => {
    const row = reportRow({ lines: [EXAMPLE_LINE] }, CATALOG, KEY);
    await insert(row);
    const stored = await one<{ input: unknown; result: unknown; saving: string }>(
      "select input, result, monthly_savings_usd as saving from reports where public_id = $1",
      [row.public_id],
    );
    expect(stored.input).toEqual(row.input);
    expect(stored.result).toEqual(row.result);
    expect(Number(stored.saving)).toBeCloseTo(row.result.saving, 3);
    // 23505 is the code the app reads as "already saved".
    await expect(insert(reportRow({ lines: [EXAMPLE_LINE] }, CATALOG, KEY))).rejects.toMatchObject({ code: "23505" });
  });

  it("has no column that could hold a person or a company", async () => {
    const columns = await rows<{ name: string }>(
      "select column_name as name from information_schema.columns where table_name = 'reports'",
    );
    expect(columns.length).toBeGreaterThan(5);
    expect(columns.filter(({ name }) => /mail|company|role|name|note/.test(name))).toEqual([]);
  });
});

describe("leads and email", () => {
  it("says which error means the report doesn't exist", async () => {
    await expect(db.query("select save_lead('zzzzzzzzzzzzzzzz', 'a@example.com', 'save')")).rejects.toMatchObject({
      code: "P0002",
    });
  });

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

  it("hands a failed email out again, and a sent one never", async () => {
    const claim = () => rows<{ id: string }>("select * from claim_emails(10, 80)");
    await db.exec("update email_outbox set status = 'failed', last_error = 'resend 500'");
    expect(await claim()).toHaveLength(1);
    await db.exec("update email_outbox set status = 'sent', sent_at = now()");
    expect(await claim()).toEqual([]);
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
