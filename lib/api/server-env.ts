import "server-only";
import { createHmac } from "node:crypto";
import type { HashKey } from "./rate-limit";

/** Read on each request, so a changed setting needs no rebuild. */

export function hashKeyFromEnv(): HashKey | null {
  const secret = process.env.IP_HASH_SECRET;
  return secret ? (value) => createHmac("sha256", secret).update(value).digest("hex") : null;
}

/** The site's own origin, or null in a copy of the app that hasn't been told it. */
export function siteOrigin(): string | null {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return site ? new URL(site).origin : null;
}

export const allowedOrigins = () => [siteOrigin()].filter((origin) => origin !== null);

/** Never pass a description, an email or a visitor's address. */
export const logEvent = (event: Record<string, unknown>) => console.info(JSON.stringify(event));
