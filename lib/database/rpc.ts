import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RateLimiter } from "@/lib/api/rate-limit";

/** Carries Postgres's code, never its text, which could quote a visitor's data. */
export class DatabaseError extends Error {
  constructor(what: string, readonly code: string | undefined) {
    super(`${what}: ${code || "no code"}`);
    this.name = "DatabaseError";
  }
}

export async function callFunction<T>(db: SupabaseClient, name: string, args: Record<string, unknown> = {}) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new DatabaseError(name, error.code);
  return data as T;
}

export const rateLimiter = (db: SupabaseClient): RateLimiter => ({
  async checkRateLimit(bucket, keyHash, limit, windowSeconds) {
    const rows = await callFunction<{ allowed: boolean; retry_after_seconds: number }[]>(db, "check_rate_limit", {
      p_bucket: bucket,
      p_key_hash: keyHash,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    const row = rows[0];
    if (!row) throw new DatabaseError("check_rate_limit", undefined);
    return { allowed: row.allowed, retryAfterSeconds: row.retry_after_seconds };
  },
});
