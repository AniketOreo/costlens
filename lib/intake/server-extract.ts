import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { CatalogModel } from "@/lib/pricing/types";
import { systemPrompt, userMessage } from "./prompt";
import { IntakeDraft } from "./schema";

/** Decided in decisions.md, D19. */
export const INTAKE_MODEL = "claude-haiku-5-5";

/** US dollars per token, for prompts under 100,000 tokens. Ours are about 3,000. */
const INPUT_USD = 0.1 / 1e6;
const OUTPUT_USD = 0.5 / 1e6;

/** Thinking counts towards this. Leaves room for six full lines. */
export const MAX_OUTPUT_TOKENS = 2000;
export const TIMEOUT_MS = 8000;

/** Booked before each call: 11,000 tokens in and 2,000 out cost $0.0021. */
export const WORST_CASE_USD = 0.0025;

export type Usage = { inputTokens: number; outputTokens: number; costUsd: number };

export type ExtractResult =
  | { status: "ok"; draft: IntakeDraft; usage: Usage }
  | { status: "invalid_output"; usage: Usage; reason: string }
  | { status: "timeout" | "error"; reason: string };

export const costOf = (inputTokens: number, outputTokens: number) =>
  inputTokens * INPUT_USD + outputTokens * OUTPUT_USD;

/**
 * One call, no retries. The reply is constrained to the schema and then
 * checked again, because a constrained reply can still be cut off or refused.
 * Never throws: the route maps every outcome to a response.
 */
export async function extractDraft(
  client: Anthropic,
  description: string,
  models: CatalogModel[],
): Promise<ExtractResult> {
  let message: Anthropic.Message;
  try {
    message = await client.messages.create(
      {
        model: INTAKE_MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: systemPrompt(models),
        messages: [{ role: "user", content: userMessage(description) }],
        output_config: { effort: "low", format: zodOutputFormat(IntakeDraft) },
      },
      { timeout: TIMEOUT_MS, maxRetries: 0 },
    );
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) return { status: "timeout", reason: "timeout" };
    if (error instanceof Anthropic.APIError) return { status: "error", reason: `api ${error.status ?? "connection"}` };
    return { status: "error", reason: error instanceof Error ? error.name : "unknown" };
  }

  const { input_tokens: inputTokens, output_tokens: outputTokens } = message.usage;
  const usage = { inputTokens, outputTokens, costUsd: costOf(inputTokens, outputTokens) };

  if (message.stop_reason !== "end_turn") {
    return { status: "invalid_output", usage, reason: `stop ${message.stop_reason}` };
  }
  const text = message.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  try {
    const parsed = IntakeDraft.safeParse(JSON.parse(text));
    return parsed.success
      ? { status: "ok", draft: parsed.data, usage }
      : { status: "invalid_output", usage, reason: "schema" };
  } catch {
    return { status: "invalid_output", usage, reason: "json" };
  }
}
