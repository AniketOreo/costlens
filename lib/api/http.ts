/** The response format every /api/v1 endpoint shares. Described in docs/api.md. */

export const MAX_BODY_BYTES = 32 * 1024;

export type ErrorCode =
  | "INVALID_INPUT"
  | "BAD_ORIGIN"
  | "TOO_LARGE"
  | "RATE_LIMITED"
  | "REPORT_NOT_FOUND"
  | "IDEMPOTENCY_CONFLICT"
  | "AI_INVALID_OUTPUT"
  | "AI_UNAVAILABLE"
  | "STORAGE_UNAVAILABLE";

const headers = (requestId: string, extra: Record<string, string> = {}) => ({
  "Cache-Control": "no-store",
  "X-Request-Id": requestId,
  ...extra,
});

export const jsonResponse = (body: unknown, status: number, requestId: string) =>
  Response.json(body, { status, headers: headers(requestId) });

export function errorResponse(
  status: number,
  code: ErrorCode,
  message: string,
  requestId: string,
  options: { fields?: Record<string, string>; retryAfterSeconds?: number } = {},
) {
  const extra: Record<string, string> = {};
  if (options.retryAfterSeconds) extra["Retry-After"] = String(options.retryAfterSeconds);
  return Response.json(
    { error: { code, message, requestId, ...(options.fields && { fields: options.fields }) } },
    { status, headers: headers(requestId, extra) },
  );
}

/** Browsers always send Origin on a cross-site POST, so a missing one is refused too. */
export function isAllowedOrigin(request: Request, allowed: string[]): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return origin === new URL(request.url).origin || allowed.includes(origin);
}

export type BodyResult = { ok: true; value: unknown } | { ok: false; reason: "type" | "size" | "json" };

/** Reads a JSON body, refusing anything over the size limit before parsing it. */
export async function readJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): Promise<BodyResult> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { ok: false, reason: "type" };
  }
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return { ok: false, reason: "size" };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) return { ok: false, reason: "size" };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, reason: "json" };
  }
}

/** The first address in X-Forwarded-For is the visitor's on Vercel. */
export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
