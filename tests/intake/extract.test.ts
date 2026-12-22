import { describe, expect, it, vi } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { costOf, extractDraft, INTAKE_MODEL, MAX_OUTPUT_TOKENS, WORST_CASE_USD } from "@/lib/intake/server-extract";

const missing = { value: null, source: "missing" };
const reply = {
  lines: [
    {
      modelId: { value: "gpt-5.5", source: "stated" },
      modelMention: "GPT-5.5",
      requestsPerMonth: { value: 50_000, source: "stated" },
      avgInputTokens: missing,
      avgOutputTokens: missing,
      taskType: { value: "chat", source: "stated" },
      quality: missing,
      repeatedPrefixShare: missing,
      delayTolerantShare: missing,
    },
  ],
};

const answer = (text: string, status = "completed") =>
  Response.json({
    status,
    steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text }] }],
    usage: { total_input_tokens: 3_000, total_output_tokens: 300, total_thought_tokens: 100 },
  });

const DESCRIPTION = "About 50,000 chats a month.";
const run = (reply: () => Response) =>
  extractDraft("test-key", DESCRIPTION, CATALOG.models, vi.fn<typeof fetch>(async () => reply()));

describe("asking Gemini for a draft", () => {
  it("sends one bounded call with the schema, and asks Google not to store it", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => answer(JSON.stringify(reply)));
    await extractDraft("test-key", DESCRIPTION, CATALOG.models, fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect(init?.headers).toMatchObject({ "x-goog-api-key": "test-key" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(init?.body as string);
    expect(body).toMatchObject({
      model: INTAKE_MODEL,
      store: false,
      generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS },
      response_format: { mime_type: "application/json", schema: { type: "object", required: ["lines"] } },
    });
    expect(body.input).toContain("<description>\nAbout 50,000 chats a month.\n</description>");
  });

  it("returns the draft and what the call would cost, thinking included", async () => {
    expect(await run(() => answer(JSON.stringify(reply)))).toEqual({
      status: "ok",
      draft: reply,
      usage: { inputTokens: 3_000, outputTokens: 400, costUsd: costOf(3_000, 400) },
    });
    expect(costOf(3_000, 400)).toBeCloseTo(0.0019);
    expect(costOf(11_000, MAX_OUTPUT_TOKENS)).toBeLessThan(WORST_CASE_USD);
  });

  it("rejects a reply that was cut off, even if it parses", async () => {
    expect(await run(() => answer(JSON.stringify(reply), "incomplete"))).toMatchObject({ status: "invalid_output" });
  });

  it("rejects a reply that isn't the schema", async () => {
    expect(await run(() => answer("{\"lines\": [{}]}"))).toMatchObject({ status: "invalid_output", reason: "schema" });
    expect(await run(() => answer("not json"))).toMatchObject({ status: "invalid_output", reason: "json" });
  });

  it("tries twice more when Google is busy, and not after any other error", async () => {
    const busyOnce = vi.fn<typeof fetch>(async () => answer(JSON.stringify(reply)));
    busyOnce.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    expect((await extractDraft("test-key", DESCRIPTION, CATALOG.models, busyOnce)).status).toBe("ok");
    expect(busyOnce).toHaveBeenCalledTimes(2);

    for (const [status, calls] of [[503, 3], [429, 1], [400, 1]]) {
      const failing = vi.fn<typeof fetch>(async () => new Response("no", { status }));
      expect(await extractDraft("test-key", DESCRIPTION, CATALOG.models, failing)).toEqual({ status: "error", reason: `api ${status}` });
      expect(failing).toHaveBeenCalledTimes(calls);
    }
  });

  it("reports a timeout, a used-up free limit and a broken connection without throwing", async () => {
    expect(await run(() => { throw new DOMException("too slow", "TimeoutError"); })).toEqual({ status: "timeout", reason: "timeout" });
    expect(await run(() => new Response("quota", { status: 429 }))).toEqual({ status: "error", reason: "api 429" });
    expect(await run(() => { throw new TypeError("fetch failed"); })).toEqual({ status: "error", reason: "TypeError" });
  });
});
