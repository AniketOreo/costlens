import "server-only";
import { createHmac } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { database } from "@/lib/database/server";
import { CATALOG } from "@/lib/pricing/catalog";
import { extractDraft } from "./server-extract";
import type { IntakeDeps, IntakeStore } from "./server-handler";

/** Database errors are thrown, so the handler can switch the AI off. Their text is only logged. */
function supabaseStore(db: SupabaseClient): IntakeStore {
  const call = async <T>(name: string, args: Record<string, unknown>) => {
    const { data, error } = await db.rpc(name, args);
    if (error) throw new Error(`${name}: ${error.code ?? error.message}`);
    return data as T;
  };
  return {
    async checkRateLimit(bucket, keyHash, limit, windowSeconds) {
      const rows = await call<{ allowed: boolean; retry_after_seconds: number }[]>("check_rate_limit", {
        p_bucket: bucket,
        p_key_hash: keyHash,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      const row = rows[0];
      if (!row) throw new Error("check_rate_limit: no row");
      return { allowed: row.allowed, retryAfterSeconds: row.retry_after_seconds };
    },
    reserve: (worstCaseUsd, dailyCapUsd) =>
      call<string | null>("reserve_llm_budget", { p_worst_case_usd: worstCaseUsd, p_daily_cap_usd: dailyCapUsd }),
    async settle(id, { status, costUsd, inputTokens, outputTokens, latencyMs }) {
      await call<boolean>("settle_llm_call", {
        p_id: id,
        p_status: status,
        p_cost_usd: costUsd,
        p_input_tokens: inputTokens,
        p_output_tokens: outputTokens,
        p_latency_ms: latencyMs,
      });
    },
  };
}

/** Reads the environment on each request, so a changed setting needs no rebuild. */
export function intakeDeps(): IntakeDeps {
  const db = database();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const secret = process.env.IP_HASH_SECRET;
  const cap = Number(process.env.LLM_DAILY_CAP_USD ?? 4);
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

  return {
    enabled: process.env.INTAKE_ENABLED === "true" && Number.isFinite(cap) && cap > 0,
    store: db && supabaseStore(db),
    extract: anthropic && ((description) => extractDraft(anthropic, description, CATALOG.models)),
    hashKey: secret ? (ip) => createHmac("sha256", secret).update(ip).digest("hex") : null,
    dailyCapUsd: cap,
    allowedOrigins: site ? [new URL(site).origin] : [],
    models: CATALOG.models,
    // Never the description or the visitor's address.
    log: (event) => console.info(JSON.stringify(event)),
  };
}
