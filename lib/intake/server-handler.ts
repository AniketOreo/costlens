import { clientIp, errorResponse, isAllowedOrigin, jsonResponse, readJsonBody } from "@/lib/api/http";
import { checkLimits, waitText, type HashKey, type RateLimiter } from "@/lib/api/rate-limit";
import type { CatalogModel } from "@/lib/pricing/types";
import { cleanDraft } from "./clean";
import { IntakeRequest } from "./schema";
import { WORST_CASE_USD, type ExtractResult } from "./server-extract";
import { isBlockedRegion } from "./server-region";

/** Per visitor. Described in ARCHITECTURE.md. */
export const RATE_LIMITS = [
  { bucket: "intake:10m", limit: 5, windowSeconds: 600 },
  { bucket: "intake:day", limit: 20, windowSeconds: 86_400 },
] as const;

export type CallStatus = "ok" | "invalid_output" | "timeout" | "error";

/** The three database functions in the first migration. */
export type IntakeStore = RateLimiter & {
  /** Null when the day's cap would be passed. */
  reserve(worstCaseUsd: number, dailyCapUsd: number): Promise<string | null>;
  settle(
    id: string,
    call: { status: CallStatus; costUsd: number; inputTokens: number | null; outputTokens: number | null; latencyMs: number },
  ): Promise<void>;
};

/**
 * Everything the handler needs from outside. Any null part switches the AI
 * off (decisions.md, D21): the visitor gets the manual form instead.
 */
export type IntakeDeps = {
  enabled: boolean;
  store: IntakeStore | null;
  extract: ((description: string) => Promise<ExtractResult>) | null;
  hashKey: HashKey | null;
  dailyCapUsd: number;
  allowedOrigins: string[];
  models: CatalogModel[];
  log?: (event: Record<string, unknown>) => void;
};

const UNAVAILABLE = "The AI is unavailable right now. Fill in the form below instead. Your text is kept.";
const BLOCKED_REGION = "The AI isn’t available in your country. Fill in the form below instead. Your text is kept.";

export async function handleIntake(request: Request, deps: IntakeDeps): Promise<Response> {
  const requestId = crypto.randomUUID();
  const log = (event: Record<string, unknown>) => deps.log?.({ route: "intake", requestId, ...event });
  const unavailable = (reason: string) => {
    log({ outcome: "unavailable", reason });
    return errorResponse(503, "AI_UNAVAILABLE", UNAVAILABLE, requestId);
  };

  if (!isAllowedOrigin(request, deps.allowedOrigins)) {
    return errorResponse(403, "BAD_ORIGIN", "This request came from another site.", requestId);
  }
  if (isBlockedRegion(request)) {
    log({ outcome: "blocked_region" });
    return errorResponse(503, "AI_UNAVAILABLE", BLOCKED_REGION, requestId);
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    return body.reason === "size"
      ? errorResponse(413, "TOO_LARGE", "That’s too long. Shorten the description and try again.", requestId)
      : errorResponse(400, "INVALID_INPUT", "Send the description as JSON.", requestId);
  }

  const { store, extract, hashKey } = deps;
  if (!deps.enabled || !store || !extract || !hashKey) return unavailable("not configured");

  // The limit is checked before anything else costs money. If the check fails, so does the request.
  try {
    const retryAfterSeconds = await checkLimits(store, RATE_LIMITS, hashKey(clientIp(request)));
    if (retryAfterSeconds !== null) {
      log({ outcome: "rate_limited" });
      return errorResponse(
        429,
        "RATE_LIMITED",
        `Too many tries. Please wait ${waitText(retryAfterSeconds)}, or fill in the form below.`,
        requestId,
        { retryAfterSeconds },
      );
    }
  } catch (error) {
    return unavailable(`rate limit check failed: ${(error as Error).message}`);
  }

  const parsed = IntakeRequest.safeParse(body.value);
  if (!parsed.success) {
    const tooShort = parsed.error.issues.some((issue) => issue.code === "too_small");
    const message = tooShort ? "Write at least a sentence about how you use LLMs." : "Use 2,000 characters or fewer.";
    return errorResponse(400, "INVALID_INPUT", message, requestId, { fields: { description: message } });
  }

  let reservation: string | null;
  try {
    reservation = await store.reserve(WORST_CASE_USD, deps.dailyCapUsd);
  } catch (error) {
    return unavailable(`reserve failed: ${(error as Error).message}`);
  }
  if (!reservation) return unavailable("daily cap reached");

  const started = Date.now();
  const result = await extract(parsed.data.description);
  const latencyMs = Date.now() - started;

  // A failed call may still be billed, so its booking stays at the worst case.
  const usage = "usage" in result ? result.usage : null;
  try {
    await store.settle(reservation, {
      status: result.status,
      costUsd: usage?.costUsd ?? WORST_CASE_USD,
      inputTokens: usage?.inputTokens ?? null,
      outputTokens: usage?.outputTokens ?? null,
      latencyMs,
    });
  } catch (error) {
    log({ outcome: "settle_failed", reason: (error as Error).message });
  }

  if (result.status === "timeout" || result.status === "error") return unavailable(result.reason);

  const draft = result.status === "ok" ? cleanDraft(result.draft, deps.models) : null;
  if (!draft) {
    log({ outcome: "invalid_output", reason: result.status === "ok" ? "empty" : result.reason, latencyMs });
    return errorResponse(
      502,
      "AI_INVALID_OUTPUT",
      "We couldn’t find a workload in that description. Fill in the form below instead. Your text is kept.",
      requestId,
    );
  }

  log({ outcome: "ok", lines: draft.lines.length, latencyMs, costUsd: usage?.costUsd });
  return jsonResponse({ draft }, 200, requestId);
}
