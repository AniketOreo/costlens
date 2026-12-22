import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";
import { allowedOrigins, hashKeyFromEnv, logEvent, siteOrigin } from "@/lib/api/server-env";
import { callFunction, DatabaseError, rateLimiter } from "@/lib/database/rpc";
import { database } from "@/lib/database/server";
import type { LeadDeps, LeadStore } from "./server-handler";
import { resendSender, sendQueued, type ClaimedEmail, type Outbox, type SendDeps } from "./server-send";

const NO_SUCH_REPORT = "P0002";

const leadStore = (db: SupabaseClient): LeadStore => ({
  ...rateLimiter(db),
  async saveLead({ publicId, email, intent, company, role, spendBand }) {
    try {
      const emailId = await callFunction<string | null>(db, "save_lead", {
        p_public_id: publicId,
        p_email: email,
        p_intent: intent,
        p_company: company ?? null,
        p_role: role ?? null,
        p_spend_band: spendBand ?? null,
      });
      return { found: true, emailId };
    } catch (error) {
      if (error instanceof DatabaseError && error.code === NO_SUCH_REPORT) return { found: false };
      throw error;
    }
  },
});

const outbox = (db: SupabaseClient): Outbox => {
  const update = async (id: string, values: Record<string, unknown>) => {
    const { error } = await db.from("email_outbox").update(values).eq("id", id);
    if (error) throw new DatabaseError("update email", error.code);
  };
  return {
    claim: (batch, dailyLimit, onlyId) =>
      callFunction<ClaimedEmail[]>(db, "claim_emails", { p_batch: batch, p_daily_limit: dailyLimit, p_only_id: onlyId }),
    markSent: (id, providerMessageId) =>
      update(id, {
        status: "sent",
        sent_at: new Date().toISOString(),
        provider_message_id: providerMessageId,
        last_error: null,
      }),
    markFailed: (id, reason) => update(id, { status: "failed", last_error: reason.slice(0, 200) }),
  };
};

/** Null until email is set up. Leads are still saved, and their emails wait in the queue. */
export function sendDeps(): SendDeps | null {
  const db = database();
  const { RESEND_API_KEY: apiKey, EMAIL_FROM: from } = process.env;
  const origin = siteOrigin();
  const dailyLimit = Number(process.env.EMAIL_DAILY_LIMIT ?? 80);
  if (!db || !apiKey || !from || !origin || !Number.isInteger(dailyLimit)) return null;
  return { outbox: outbox(db), send: resendSender(apiKey, from), siteOrigin: origin, dailyLimit, log: logEvent };
}

export function leadDeps(): LeadDeps {
  const db = database();
  return {
    store: db && leadStore(db),
    hashKey: hashKeyFromEnv(),
    allowedOrigins: allowedOrigins(),
    log: logEvent,
    sendLater: (emailId) =>
      after(async () => {
        const deps = sendDeps();
        if (!deps) return logEvent({ route: "email", outcome: "not configured" });
        try {
          await sendQueued(deps, { batch: 1, onlyId: emailId });
        } catch (error) {
          // It is still queued, so the daily job sends it.
          logEvent({ route: "email", outcome: "unavailable", reason: (error as Error).message });
        }
      }),
  };
}
