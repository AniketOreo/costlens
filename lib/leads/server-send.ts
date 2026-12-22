import type { LeadIntent } from "@/lib/contracts";
import { emailFor, type EmailContent } from "./email";

export type ClaimedEmail = {
  id: string;
  template: LeadIntent;
  email: string;
  public_id: string;
  current_monthly_usd: number;
  optimised_monthly_usd: number;
};

export type Outbox = {
  /** Marks the emails as being sent, so no one else picks them up. */
  claim(batch: number, dailyLimit: number, onlyId: string | null): Promise<ClaimedEmail[]>;
  markSent(id: string, providerMessageId: string): Promise<void>;
  markFailed(id: string, reason: string): Promise<void>;
};

/** Throws with a short reason, never the address, when the provider refuses. */
export type SendEmail = (to: string, content: EmailContent, idempotencyKey: string) => Promise<string>;

export type SendDeps = {
  outbox: Outbox;
  send: SendEmail;
  siteOrigin: string;
  dailyLimit: number;
  log?: (event: Record<string, unknown>) => void;
};

/** Sends queued emails. A failed one stays queued for the daily job, up to 5 attempts. */
export async function sendQueued(deps: SendDeps, { batch, onlyId = null }: { batch: number; onlyId?: string | null }) {
  const claimed = await deps.outbox.claim(batch, deps.dailyLimit, onlyId);
  let sent = 0;
  for (const job of claimed) {
    try {
      const content = emailFor({
        intent: job.template,
        reportUrl: `${deps.siteOrigin}/report/${job.public_id}`,
        currentMonthlyUsd: Number(job.current_monthly_usd),
        optimisedMonthlyUsd: Number(job.optimised_monthly_usd),
      });
      // The outbox id is the provider's key too, so a repeat within a day can't arrive twice.
      await deps.outbox.markSent(job.id, await deps.send(job.email, content, job.id));
      sent += 1;
    } catch (error) {
      const reason = (error as Error).message;
      deps.log?.({ route: "email", outcome: "failed", emailId: job.id, reason });
      await deps.outbox.markFailed(job.id, reason);
    }
  }
  return { claimed: claimed.length, sent };
}

const TIMEOUT_MS = 8_000;

/** One POST, so their SDK isn't needed. https://resend.com/docs/api-reference/emails/send-email */
export const resendSender =
  (apiKey: string, from: string, fetcher: typeof fetch = fetch): SendEmail =>
  async (to, { subject, text, html }, idempotencyKey) => {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`resend ${response.status}`);
    return ((await response.json()) as { id: string }).id;
  };
