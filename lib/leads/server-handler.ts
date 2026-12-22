import { guardPost, storageUnavailable, tooManyTries, type GuardDeps } from "@/lib/api/guard";
import { errorResponse, jsonResponse } from "@/lib/api/http";
import { checkLimits, type RateLimiter } from "@/lib/api/rate-limit";
import { LeadRequest } from "@/lib/contracts";

/** Per visitor. Described in docs/api.md. */
export const LEAD_LIMITS = [{ bucket: "leads:hour", limit: 5, windowSeconds: 3_600 }] as const;
/** Per address, so the form can't be used to flood someone else's inbox. */
export const EMAIL_LIMITS = [{ bucket: "leads:email:day", limit: 3, windowSeconds: 86_400 }] as const;

export type LeadStore = RateLimiter & {
  /** The queued email's id, or null if it was queued before. */
  saveLead(lead: Omit<LeadRequest, "website">): Promise<{ found: true; emailId: string | null } | { found: false }>;
};

export type LeadDeps = GuardDeps<LeadStore> & {
  /** Runs after the response, so the visitor doesn't wait for the email. */
  sendLater: (emailId: string) => void;
};

/**
 * Saves the lead and its queued email together. The answer is the same whether
 * or not the address is known, so the form can't be used to look people up.
 */
export async function handleLead(request: Request, deps: LeadDeps): Promise<Response> {
  const requestId = crypto.randomUUID();
  const log = (event: Record<string, unknown>) => deps.log?.({ route: "leads", requestId, ...event });
  const accepted = () => jsonResponse({ status: "accepted" }, 202, requestId);

  const guarded = await guardPost(request, { ...deps, log }, LEAD_LIMITS, requestId);
  if (!guarded.ok) return guarded.response;
  const { store, hashKey } = guarded;

  const parsed = LeadRequest.safeParse(guarded.body);
  if (!parsed.success) {
    const aboutEmail = parsed.error.issues.some((issue) => issue.path[0] === "email");
    const message = aboutEmail ? "Enter an email address like name@company.com." : "Check the form and try again.";
    return errorResponse(400, "INVALID_INPUT", message, requestId, aboutEmail ? { fields: { email: message } } : {});
  }

  const { website, ...lead } = parsed.data;
  if (website) {
    log({ outcome: "trapped" });
    return accepted();
  }

  try {
    const retryAfterSeconds = await checkLimits(store, EMAIL_LIMITS, hashKey(lead.email.toLowerCase()));
    if (retryAfterSeconds !== null) {
      log({ outcome: "rate_limited" });
      return tooManyTries(retryAfterSeconds, requestId);
    }
    const result = await store.saveLead(lead);
    if (!result.found) {
      return errorResponse(404, "REPORT_NOT_FOUND", "That report doesn’t exist any more. Save it again.", requestId);
    }
    if (result.emailId) deps.sendLater(result.emailId);
    log({ outcome: "accepted", intent: lead.intent });
    return accepted();
  } catch (error) {
    log({ outcome: "unavailable", reason: (error as Error).message });
    return storageUnavailable(requestId);
  }
}
