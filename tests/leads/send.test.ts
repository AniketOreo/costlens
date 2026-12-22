import { describe, expect, it, vi } from "vitest";
import { emailFor } from "@/lib/leads/email";
import { resendSender, sendQueued, type ClaimedEmail, type Outbox, type SendEmail } from "@/lib/leads/server-send";

const job = (id: string): ClaimedEmail => ({
  id,
  template: "save",
  email: `${id}@example.com`,
  public_id: "abcdefghijklmnop",
  current_monthly_usd: 4000,
  optimised_monthly_usd: 448.33,
});

function setup(jobs: ClaimedEmail[]) {
  const outbox = {
    claim: vi.fn<Outbox["claim"]>(async () => jobs),
    markSent: vi.fn<Outbox["markSent"]>(async () => {}),
    markFailed: vi.fn<Outbox["markFailed"]>(async () => {}),
  };
  const send = vi.fn<SendEmail>(async () => "resend-1");
  const log = vi.fn();
  return { outbox, send, log, deps: { outbox, send, log, siteOrigin: "https://costlens.example", dailyLimit: 80 } };
}

describe("sending queued email", () => {
  it("sends the figures and the link, then marks it sent", async () => {
    const { deps, outbox, send } = setup([job("one")]);
    expect(await sendQueued(deps, { batch: 1, onlyId: "one" })).toEqual({ claimed: 1, sent: 1 });
    expect(outbox.claim).toHaveBeenCalledWith(1, 80, "one");
    const [to, content, key] = send.mock.calls[0];
    expect([to, key]).toEqual(["one@example.com", "one"]);
    expect(content.subject).toBe("Your report: save $3,552 a month on LLMs");
    expect(content.text).toContain("https://costlens.example/report/abcdefghijklmnop");
    expect(outbox.markSent).toHaveBeenCalledWith("one", "resend-1");
  });

  it("keeps a failed email for later and carries on with the rest", async () => {
    const { deps, outbox, send, log } = setup([job("one"), job("two")]);
    send.mockRejectedValueOnce(new Error("resend 500"));
    expect(await sendQueued(deps, { batch: 7 })).toEqual({ claimed: 2, sent: 1 });
    expect(outbox.markFailed).toHaveBeenCalledWith("one", "resend 500");
    expect(outbox.markSent).toHaveBeenCalledWith("two", "resend-1");
    expect(JSON.stringify(log.mock.calls)).not.toContain("@");
  });
});

describe("the Resend request", () => {
  it("carries the key that stops duplicates, and throws only the status", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ id: "resend-1" }));
    const send = resendSender("test-key", "CostLens <reports@costlens.example>", fetcher);
    const content = { subject: "s", text: "t", html: "h" };
    expect(await send("a@example.com", content, "email-1")).toBe("resend-1");
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer test-key", "Idempotency-Key": "email-1" });
    expect(JSON.parse(init?.body as string)).toEqual({ from: "CostLens <reports@costlens.example>", to: ["a@example.com"], ...content });

    fetcher.mockResolvedValue(Response.json({ message: "a@example.com is invalid" }, { status: 422 }));
    await expect(send("a@example.com", content, "email-1")).rejects.toThrow(/^resend 422$/);
  });
});

describe("email wording", () => {
  const report = { reportUrl: "https://costlens.example/report/abcdefghijklmnop", currentMonthlyUsd: 60, optimisedMonthlyUsd: 40 };

  it("doesn't advertise a saving too small to be worth it", () => {
    expect(emailFor({ intent: "save", ...report }).subject).toBe("Your CostLens report");
  });

  it("tells whoever receives it why, for every purpose", () => {
    for (const intent of ["save", "call", "price_alert"] as const) {
      const { text, html } = emailFor({ intent, ...report });
      for (const part of [text, html]) {
        expect(part).toContain("If it wasn’t you, ignore this email");
        expect(part).toContain(report.reportUrl);
      }
    }
  });
});
