import { clientIp, errorResponse, isAllowedOrigin, readJsonBody } from "./http";
import { checkLimits, waitText, type HashKey, type RateLimit, type RateLimiter } from "./rate-limit";

export type GuardDeps<Store extends RateLimiter> = {
  /** Null until the database and its secrets are set. */
  store: Store | null;
  hashKey: HashKey | null;
  allowedOrigins: string[];
  log?: (event: Record<string, unknown>) => void;
};

type Guarded<Store> =
  | { ok: false; response: Response }
  | { ok: true; body: unknown; store: Store; hashKey: HashKey };

export const tooManyTries = (retryAfterSeconds: number, requestId: string) =>
  errorResponse(429, "RATE_LIMITED", `Too many tries. Please wait ${waitText(retryAfterSeconds)}.`, requestId, {
    retryAfterSeconds,
  });

export const storageUnavailable = (requestId: string) =>
  errorResponse(503, "STORAGE_UNAVAILABLE", "Saving isn’t working right now. Your results are still on this page.", requestId);

/** The checks every storing endpoint makes before its own work. Order is fixed in docs/api.md. */
export async function guardPost<Store extends RateLimiter>(
  request: Request,
  deps: GuardDeps<Store>,
  limits: readonly RateLimit[],
  requestId: string,
): Promise<Guarded<Store>> {
  const refuse = (response: Response) => ({ ok: false, response }) as const;

  if (!isAllowedOrigin(request, deps.allowedOrigins)) {
    return refuse(errorResponse(403, "BAD_ORIGIN", "This request came from another site.", requestId));
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    return refuse(
      body.reason === "size"
        ? errorResponse(413, "TOO_LARGE", "That’s too much to send at once.", requestId)
        : errorResponse(400, "INVALID_INPUT", "Send the request as JSON.", requestId),
    );
  }

  const { store, hashKey } = deps;
  if (!store || !hashKey) {
    deps.log?.({ outcome: "unavailable", reason: "not configured" });
    return refuse(storageUnavailable(requestId));
  }
  try {
    const retryAfterSeconds = await checkLimits(store, limits, hashKey(clientIp(request)));
    if (retryAfterSeconds !== null) {
      deps.log?.({ outcome: "rate_limited" });
      return refuse(tooManyTries(retryAfterSeconds, requestId));
    }
  } catch (error) {
    deps.log?.({ outcome: "unavailable", reason: (error as Error).message });
    return refuse(storageUnavailable(requestId));
  }
  return { ok: true, body: body.value, store, hashKey };
}
