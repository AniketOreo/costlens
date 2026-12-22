/** Limits per visitor, counted in Postgres (decisions.md, D14). */

export type RateLimit = { bucket: string; limit: number; windowSeconds: number };

export type RateLimiter = {
  checkRateLimit(bucket: string, keyHash: string, limit: number, windowSeconds: number): Promise<{
    allowed: boolean;
    retryAfterSeconds: number;
  }>;
};

/** Turns an address into a key that can't be reversed without the server's secret. */
export type HashKey = (value: string) => string;

/** Counts one try against every limit. Returns how long to wait, or null if the visitor may go on. */
export async function checkLimits(
  limiter: RateLimiter,
  limits: readonly RateLimit[],
  keyHash: string,
): Promise<number | null> {
  const checks = await Promise.all(
    limits.map(({ bucket, limit, windowSeconds }) => limiter.checkRateLimit(bucket, keyHash, limit, windowSeconds)),
  );
  const blocked = checks.filter((check) => !check.allowed);
  return blocked.length > 0 ? Math.max(...blocked.map((check) => check.retryAfterSeconds)) : null;
}

export const waitText = (seconds: number) => {
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "1 hour" : `${hours} hours`;
};
