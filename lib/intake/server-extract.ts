import { z } from "zod";
import type { CatalogModel } from "@/lib/pricing/types";
import { systemPrompt, userMessage } from "./prompt";
import { IntakeDraft } from "./schema";

/** Decided in decisions.md, D61. */
export const INTAKE_MODEL = "gemini-3.5-flash-lite";

/**
 * US dollars per token on Google's paid tier. The free tier charges nothing, but calls are
 * still counted at these rates, so the daily cap holds if billing is ever turned on.
 */
const INPUT_USD = 0.3 / 1e6;
const OUTPUT_USD = 2.5 / 1e6;

/** Thinking counts towards this. Leaves room for six full lines. */
export const MAX_OUTPUT_TOKENS = 2000;
/** Covers the retries too, so nobody waits longer than this. */
export const TIMEOUT_MS = 20_000;
/** Google's free tier is often busy for a moment, so a busy answer gets two more tries. */
const RETRY_WAITS_MS = [500, 1500];

/** Booked before each call: 11,000 tokens in and 2,000 out would cost $0.0083. */
export const WORST_CASE_USD = 0.009;

export type Usage = { inputTokens: number; outputTokens: number; costUsd: number };

export type ExtractResult =
  | { status: "ok"; draft: IntakeDraft; usage: Usage }
  | { status: "invalid_output"; usage: Usage; reason: string }
  | { status: "timeout" | "error"; reason: string };

export const costOf = (inputTokens: number, outputTokens: number) =>
  inputTokens * INPUT_USD + outputTokens * OUTPUT_USD;

/** The parts of Google's reply that we read. */
const Reply = z.object({
  status: z.string(),
  steps: z
    .array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional() }))
    .default([]),
  usage: z.object({
    total_input_tokens: z.number().default(0),
    total_output_tokens: z.number().default(0),
    total_thought_tokens: z.number().default(0),
  }),
});

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const REPLY_SCHEMA = z.toJSONSchema(IntakeDraft);

/**
 * One POST, so their SDK isn't needed. It is repeated only when Google says it
 * is busy (503). The reply is constrained to the schema and then
 * checked again, because a constrained reply can still be cut off or refused.
 * Never throws: the route maps every outcome to a response.
 * https://aistudio.google.com/docs/structured-output
 */
export async function extractDraft(
  apiKey: string,
  description: string,
  models: CatalogModel[],
  fetcher: typeof fetch = fetch,
): Promise<ExtractResult> {
  let reply: z.infer<typeof Reply>;
  try {
    const init: RequestInit = {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20", "Content-Type": "application/json" },
      body: JSON.stringify({
        model: INTAKE_MODEL,
        system_instruction: systemPrompt(models),
        input: userMessage(description),
        response_format: { type: "text", mime_type: "application/json", schema: REPLY_SCHEMA },
        generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS, thinking_level: "low" },
        store: false,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    };
    let response = await fetcher(ENDPOINT, init);
    for (const wait of RETRY_WAITS_MS) {
      if (response.status !== 503) break;
      await new Promise((resolve) => setTimeout(resolve, wait));
      response = await fetcher(ENDPOINT, init);
    }
    if (!response.ok) return { status: "error", reason: `api ${response.status}` };
    reply = Reply.parse(await response.json());
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    return name === "TimeoutError" ? { status: "timeout", reason: "timeout" } : { status: "error", reason: name };
  }

  const inputTokens = reply.usage.total_input_tokens;
  const outputTokens = reply.usage.total_output_tokens + reply.usage.total_thought_tokens;
  const usage = { inputTokens, outputTokens, costUsd: costOf(inputTokens, outputTokens) };

  if (reply.status !== "completed") return { status: "invalid_output", usage, reason: `status ${reply.status}` };
  const text = reply.steps
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
    .join("");
  try {
    const parsed = IntakeDraft.safeParse(JSON.parse(text));
    return parsed.success
      ? { status: "ok", draft: parsed.data, usage }
      : { status: "invalid_output", usage, reason: "schema" };
  } catch {
    return { status: "invalid_output", usage, reason: "json" };
  }
}
