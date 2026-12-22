import { describe, expect, it, vi } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { WORST_CASE_USD, type ExtractResult } from "@/lib/intake/server-extract";
import { handleIntake, type IntakeDeps, type IntakeStore } from "@/lib/intake/server-handler";

const SITE = "http://localhost:3000";
const missing = { value: null, source: "missing" as const };
const goodLine = {
  modelId: { value: "gpt-5.5", source: "stated" as const },
  modelMention: "GPT-5.5",
  requestsPerMonth: { value: 50_000, source: "stated" as const },
  avgInputTokens: missing,
  avgOutputTokens: missing,
  taskType: { value: "chat" as const, source: "stated" as const },
  quality: missing,
  repeatedPrefixShare: missing,
  delayTolerantShare: missing,
};
const usage = { inputTokens: 3_000, outputTokens: 400, costUsd: 0.0005 };

function fakeStore() {
  return {
    checkRateLimit: vi.fn<IntakeStore["checkRateLimit"]>(async () => ({ allowed: true, retryAfterSeconds: 1 })),
    reserve: vi.fn<IntakeStore["reserve"]>(async () => "reservation-1"),
    settle: vi.fn<IntakeStore["settle"]>(async () => {}),
  };
}

function setup(result: ExtractResult = { status: "ok", draft: { lines: [goodLine] }, usage }, deps: Partial<IntakeDeps> = {}) {
  const store = fakeStore();
  const extract = vi.fn(async () => result);
  const all: IntakeDeps = {
    enabled: true,
    store,
    extract,
    hashKey: (ip) => `hash-of-${ip}`,
    dailyCapUsd: 4,
    allowedOrigins: [],
    models: CATALOG.models,
    ...deps,
  };
  return { store, extract, send: (request = post()) => handleIntake(request, all) };
}

function post(body: unknown = { description: "About 50,000 chats a month on GPT-5.5." }, headers: Record<string, string> = {}) {
  return new Request(`${SITE}/api/v1/intake`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE, "x-forwarded-for": "203.0.113.7, 10.0.0.1", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const errorCode = async (response: Response) => ((await response.json()) as { error: { code: string } }).error.code;

describe("POST /api/v1/intake", () => {
  it("returns the checked draft and books the real cost", async () => {
    const { send, store } = setup();
    const response = await send();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(await response.json()).toEqual({ draft: { lines: [goodLine] } });
    expect(store.reserve).toHaveBeenCalledWith(WORST_CASE_USD, 4);
    expect(store.settle).toHaveBeenCalledWith("reservation-1", expect.objectContaining({ status: "ok", costUsd: 0.0005 }));
  });

  it("limits each visitor by a hash of their address", async () => {
    const { send, store } = setup();
    await send();
    expect(store.checkRateLimit).toHaveBeenCalledWith("intake:10m", "hash-of-203.0.113.7", 5, 600);
    expect(store.checkRateLimit).toHaveBeenCalledWith("intake:day", "hash-of-203.0.113.7", 20, 86_400);
  });

  it("refuses another site, before any work", async () => {
    const { send, store } = setup();
    const response = await send(post(undefined, { origin: "https://evil.example" }));
    expect(response.status).toBe(403);
    expect(store.checkRateLimit).not.toHaveBeenCalled();
  });

  it("refuses a body over 32 KB and one that isn't JSON", async () => {
    const { send } = setup();
    expect((await send(post({ description: "a".repeat(33_000) }))).status).toBe(413);
    expect(await errorCode(await send(post("{oops")))).toBe("INVALID_INPUT");
  });

  it("is switched off when a key, the database or the flag is missing", async () => {
    for (const missingPart of [{ enabled: false }, { store: null }, { extract: null }, { hashKey: null }]) {
      const { send, extract } = setup(undefined, missingPart);
      const response = await send();
      expect(response.status).toBe(503);
      expect(await errorCode(response)).toBe("AI_UNAVAILABLE");
      expect(extract).not.toHaveBeenCalled();
    }
  });

  it("says how long to wait when the limit is reached", async () => {
    const { send, extract, store } = setup();
    store.checkRateLimit.mockImplementation(async (bucket: string) =>
      bucket === "intake:day" ? { allowed: false, retryAfterSeconds: 3_000 } : { allowed: true, retryAfterSeconds: 1 },
    );
    const response = await send();
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("3000");
    expect(((await response.json()) as { error: { message: string } }).error.message).toContain("50 minutes");
    expect(extract).not.toHaveBeenCalled();
  });

  it("switches the AI off if the limit can't be checked", async () => {
    const { send, store, extract } = setup();
    store.checkRateLimit.mockRejectedValue(new Error("connection refused"));
    expect((await send()).status).toBe(503);
    expect(extract).not.toHaveBeenCalled();
  });

  it("rejects a description that is too short, without spending", async () => {
    const { send, store } = setup();
    const response = await send(post({ description: "hi" }));
    expect(response.status).toBe(400);
    expect(store.reserve).not.toHaveBeenCalled();
  });

  it("doesn't call Claude once the day's cap is reached", async () => {
    const { send, store, extract } = setup();
    store.reserve.mockResolvedValue(null);
    expect(await errorCode(await send())).toBe("AI_UNAVAILABLE");
    expect(extract).not.toHaveBeenCalled();
  });

  it("keeps the worst case booked when the call times out", async () => {
    const { send, store } = setup({ status: "timeout", reason: "timeout" });
    expect((await send()).status).toBe(503);
    expect(store.settle).toHaveBeenCalledWith(
      "reservation-1",
      expect.objectContaining({ status: "timeout", costUsd: WORST_CASE_USD, inputTokens: null }),
    );
  });

  it("returns AI_INVALID_OUTPUT for a bad or empty reply, and still books its cost", async () => {
    const bad = setup({ status: "invalid_output", usage, reason: "schema" });
    const response = await bad.send();
    expect(response.status).toBe(502);
    expect(await errorCode(response)).toBe("AI_INVALID_OUTPUT");
    expect(bad.store.settle).toHaveBeenCalledWith("reservation-1", expect.objectContaining({ costUsd: 0.0005 }));

    const empty = setup({ status: "ok", draft: { lines: [] }, usage });
    expect((await empty.send()).status).toBe(502);
  });

  it("still answers if booking the real cost fails", async () => {
    const { send, store } = setup();
    store.settle.mockRejectedValue(new Error("timeout"));
    expect((await send()).status).toBe(200);
  });

  it("sends nothing to Google from countries where its free tier isn't allowed", async () => {
    const { send, store, extract } = setup();
    for (const country of ["DE", "NO", "CH", "GB"]) {
      const response = await send(post(undefined, { "x-vercel-ip-country": country }));
      expect(response.status).toBe(503);
      expect(await errorCode(response)).toBe("AI_UNAVAILABLE");
    }
    expect(extract).not.toHaveBeenCalled();
    expect(store.reserve).not.toHaveBeenCalled();
    expect((await send(post(undefined, { "x-vercel-ip-country": "IN" }))).status).toBe(200);
  });
});
