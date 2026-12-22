import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { calculateReport } from "@/lib/engine/calculate";
import { CATALOG } from "@/lib/pricing/catalog";
import { handleReport, newPublicId, reportRow, type ReportDeps, type ReportStore } from "@/lib/reports/server-handler";
import { lineReason } from "@/lib/results/explain";
import { EXAMPLE_LINE } from "@/lib/workload/example";

const SITE = "http://localhost:3000";
const KEY = randomUUID();
const workload = { lines: [EXAMPLE_LINE] };

function setup(deps: Partial<ReportDeps> = {}) {
  const store = {
    checkRateLimit: vi.fn<ReportStore["checkRateLimit"]>(async () => ({ allowed: true, retryAfterSeconds: 1 })),
    insert: vi.fn<ReportStore["insert"]>(async () => true),
    findByKey: vi.fn<ReportStore["findByKey"]>(async () => null),
  };
  const all = {
    store,
    hashKey: (ip: string) => `hash-of-${ip}`,
    allowedOrigins: [],
    siteOrigin: "https://costlens.example",
    catalog: CATALOG,
    ...deps,
  };
  return { store, send: (request = post()) => handleReport(request, all) };
}

const post = (body: unknown = { workload }, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/v1/reports`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE, "idempotency-key": KEY, "x-forwarded-for": "203.0.113.7", ...headers },
    body: JSON.stringify(body),
  });
const errorCode = async (response: Response) => ((await response.json()) as { error: { code: string } }).error.code;

describe("POST /api/v1/reports", () => {
  it("stores the server's own calculation and returns the public address", async () => {
    const { send, store } = setup();
    const response = await send();
    expect(response.status).toBe(201);
    const row = store.insert.mock.calls[0][0];
    expect(row.result).toEqual({ ...calculateReport(workload, CATALOG), catalog: expect.anything() });
    expect(await response.json()).toEqual({
      publicId: row.public_id,
      url: `https://costlens.example/report/${row.public_id}`,
      currentMonthlyUsd: 4000,
      optimisedMonthlyUsd: row.optimised_monthly_usd,
    });
    expect(store.checkRateLimit).toHaveBeenCalledWith("reports:hour", "hash-of-203.0.113.7", 20, 3_600);
  });

  it("refuses figures, names or notes sent along with the workload", async () => {
    const { send, store } = setup();
    for (const body of [
      { workload, result: { saving: 1_000_000 } },
      { workload: { lines: [{ ...EXAMPLE_LINE, label: "Acme support bot" }] } },
      { workload, email: "founder@example.com" },
      { workload: { lines: [] } },
      { workload: { lines: [{ ...EXAMPLE_LINE, modelId: "no-such-model" }] } },
    ]) {
      const response = await send(post(body));
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe("INVALID_INPUT");
    }
    expect(store.insert).not.toHaveBeenCalled();
  });

  it("keeps the prices it used, so a later price change can't alter an old report", () => {
    const { result } = reportRow(workload, CATALOG, KEY);
    const { catalog, ...report } = JSON.parse(JSON.stringify(result)) as typeof result;
    expect(catalog.models.length).toBeLessThan(CATALOG.models.length);
    // Everything the page says about the report can be worked out from the snapshot alone.
    expect(lineReason(report.lines[0], catalog)).toBe(lineReason(report.lines[0], CATALOG));
    expect(JSON.stringify(result).length).toBeLessThan(20_000);
  });

  it("returns the first report when a request is repeated", async () => {
    const { send, store } = setup();
    const first = reportRow(workload, CATALOG, KEY);
    store.insert.mockResolvedValue(false);
    store.findByKey.mockResolvedValue(first);
    const response = await send();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ publicId: first.public_id });
  });

  it("refuses a used key with a different workload, and a missing key", async () => {
    const { send, store } = setup();
    store.insert.mockResolvedValue(false);
    store.findByKey.mockResolvedValue(reportRow({ lines: [{ ...EXAMPLE_LINE, requestsPerMonth: 1 }] }, CATALOG, KEY));
    const response = await send();
    expect(response.status).toBe(409);
    expect(await errorCode(response)).toBe("IDEMPOTENCY_CONFLICT");
    expect((await send(post(undefined, { "idempotency-key": "again" }))).status).toBe(400);
  });

  it("refuses a bill the database can't hold", async () => {
    const huge = { ...EXAMPLE_LINE, requestsPerMonth: 1_000_000_000, avgInputTokens: 1_000_000, avgOutputTokens: 128_000 };
    const { send, store } = setup();
    expect((await send(post({ workload: { lines: Array(10).fill(huge) } }))).status).toBe(400);
    expect(store.insert).not.toHaveBeenCalled();
  });

  it("refuses other sites and too many tries, before calculating anything", async () => {
    const { send, store } = setup();
    expect((await send(post(undefined, { origin: "https://evil.example" }))).status).toBe(403);
    store.checkRateLimit.mockResolvedValue({ allowed: false, retryAfterSeconds: 600 });
    const response = await send();
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("600");
    expect(store.insert).not.toHaveBeenCalled();
  });

  it("says saving is unavailable, without the cause, when storage is missing or fails", async () => {
    const log = vi.fn();
    const broken = setup({ log });
    broken.store.insert.mockRejectedValue(new Error("insert report: 57P01"));
    for (const { send } of [setup({ store: null }), setup({ hashKey: null }), broken]) {
      const response = await send();
      expect(response.status).toBe(503);
      const text = await response.text();
      expect(text).toContain("STORAGE_UNAVAILABLE");
      expect(text).not.toContain("57P01");
    }
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ reason: "insert report: 57P01" }));
  });
});

describe("public ids", () => {
  it("are 16 URL-safe characters and don't repeat", () => {
    const ids = Array.from({ length: 500 }, newPublicId);
    expect(ids.every((id) => /^[A-Za-z0-9_-]{16}$/.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(500);
  });
});
