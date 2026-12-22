import { createHash, timingSafeEqual } from "node:crypto";

/** Vercel sends the secret with each scheduled run. Hashing first gives both sides one length to compare. */
export function isCronRequest(request: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}
