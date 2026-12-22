import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allowedOrigins, hashKeyFromEnv, logEvent, siteOrigin } from "@/lib/api/server-env";
import { DatabaseError, rateLimiter } from "@/lib/database/rpc";
import { database } from "@/lib/database/server";
import { CATALOG } from "@/lib/pricing/catalog";
import type { ReportDeps, ReportStore, StoredReport } from "./server-handler";

const UNIQUE_VIOLATION = "23505";

const supabaseStore = (db: SupabaseClient): ReportStore => ({
  ...rateLimiter(db),
  async insert(row) {
    const { error } = await db.from("reports").insert(row);
    if (error?.code === UNIQUE_VIOLATION) return false;
    if (error) throw new DatabaseError("insert report", error.code);
    return true;
  },
  async findByKey(idempotencyKey) {
    const { data, error } = await db
      .from("reports")
      .select("public_id, input, current_monthly_usd, optimised_monthly_usd")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle<StoredReport>();
    if (error) throw new DatabaseError("find report by key", error.code);
    return data;
  },
});

export function reportDeps(): ReportDeps {
  const db = database();
  return {
    store: db && supabaseStore(db),
    hashKey: hashKeyFromEnv(),
    allowedOrigins: allowedOrigins(),
    siteOrigin: siteOrigin(),
    catalog: CATALOG,
    log: logEvent,
  };
}
