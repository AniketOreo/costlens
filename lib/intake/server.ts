import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allowedOrigins, hashKeyFromEnv, logEvent } from "@/lib/api/server-env";
import { callFunction, rateLimiter } from "@/lib/database/rpc";
import { database } from "@/lib/database/server";
import { CATALOG } from "@/lib/pricing/catalog";
import { extractDraft } from "./server-extract";
import type { IntakeDeps, IntakeStore } from "./server-handler";

/** Database errors are thrown, so the handler can switch the AI off. */
const supabaseStore = (db: SupabaseClient): IntakeStore => ({
  ...rateLimiter(db),
  reserve: (worstCaseUsd, dailyCapUsd) =>
    callFunction<string | null>(db, "reserve_llm_budget", {
      p_worst_case_usd: worstCaseUsd,
      p_daily_cap_usd: dailyCapUsd,
    }),
  async settle(id, { status, costUsd, inputTokens, outputTokens, latencyMs }) {
    await callFunction<boolean>(db, "settle_llm_call", {
      p_id: id,
      p_status: status,
      p_cost_usd: costUsd,
      p_input_tokens: inputTokens,
      p_output_tokens: outputTokens,
      p_latency_ms: latencyMs,
    });
  },
});

export function intakeDeps(): IntakeDeps {
  const db = database();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const cap = Number(process.env.LLM_DAILY_CAP_USD ?? 4);
  const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

  return {
    enabled: process.env.INTAKE_ENABLED === "true" && Number.isFinite(cap) && cap > 0,
    store: db && supabaseStore(db),
    extract: anthropic && ((description) => extractDraft(anthropic, description, CATALOG.models)),
    hashKey: hashKeyFromEnv(),
    dailyCapUsd: cap,
    allowedOrigins: allowedOrigins(),
    models: CATALOG.models,
    log: logEvent,
  };
}
