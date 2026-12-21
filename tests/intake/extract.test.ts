import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { costOf, extractDraft, INTAKE_MODEL, MAX_OUTPUT_TOKENS, TIMEOUT_MS } from "@/lib/intake/server-extract";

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

const message = (text: string, stop_reason = "end_turn") => ({
  stop_reason,
  content: [{ type: "text", text }],
  usage: { input_tokens: 3_000, output_tokens: 400 },
});

/** Only the one method the code calls. No network. */
function fakeClient(answer: () => unknown) {
  const create = vi.fn(async () => answer());
  return { client: { messages: { create } } as unknown as Anthropic, create };
}
const run = (answer: () => unknown) => extractDraft(fakeClient(answer).client, "About 50,000 chats a month.", CATALOG.models);

describe("asking Claude for a draft", () => {
  it("sends one bounded call to Haiku with the schema and no retries", async () => {
    const { client, create } = fakeClient(() => message(JSON.stringify(reply)));
    await extractDraft(client, "About 50,000 chats a month.", CATALOG.models);
    const [params, options] = create.mock.calls[0] as unknown as [Anthropic.MessageCreateParamsNonStreaming, unknown];
    expect(params.model).toBe(INTAKE_MODEL);
    expect(params.max_tokens).toBe(MAX_OUTPUT_TOKENS);
    expect(params.output_config?.effort).toBe("low");
    expect(params.output_config?.format?.type).toBe("json_schema");
    expect(params.messages[0].content).toContain("<description>\nAbout 50,000 chats a month.\n</description>");
    expect(params).not.toHaveProperty("temperature");
    expect(options).toEqual({ timeout: TIMEOUT_MS, maxRetries: 0 });
  });

  it("returns the draft and what the call cost", async () => {
    const result = await run(() => message(JSON.stringify(reply)));
    expect(result).toEqual({
      status: "ok",
      draft: reply,
      usage: { inputTokens: 3_000, outputTokens: 400, costUsd: costOf(3_000, 400) },
    });
    expect(costOf(3_000, 400)).toBeCloseTo(0.0005);
  });

  it("rejects a reply that was cut off, even if it parses", async () => {
    expect(await run(() => message(JSON.stringify(reply), "max_tokens"))).toMatchObject({ status: "invalid_output" });
  });

  it("rejects a reply that isn't the schema", async () => {
    expect(await run(() => message("{\"lines\": [{}]}"))).toMatchObject({ status: "invalid_output", reason: "schema" });
    expect(await run(() => message("not json"))).toMatchObject({ status: "invalid_output", reason: "json" });
  });

  it("reports a timeout and an API error without throwing", async () => {
    expect(await run(() => { throw new Anthropic.APIConnectionTimeoutError(); })).toEqual({ status: "timeout", reason: "timeout" });
    const overloaded = new Anthropic.APIError(529, undefined, "overloaded", new Headers());
    expect(await run(() => { throw overloaded; })).toEqual({ status: "error", reason: "api 529" });
  });
});
