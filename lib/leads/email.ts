import type { LeadIntent } from "@/lib/contracts";
import { formatMoney } from "@/lib/currency/convert";

export type EmailJob = {
  intent: LeadIntent;
  reportUrl: string;
  currentMonthlyUsd: number;
  optimisedMonthlyUsd: number;
};

export type EmailContent = { subject: string; text: string; html: string };

const usd = (amount: number) => formatMoney(amount, "USD");

/**
 * Built only from our own words, the report's figures and its link. Nothing a
 * visitor typed goes in, so the form can't be used to send someone else a message.
 */
export function emailFor({ intent, reportUrl, currentMonthlyUsd, optimisedMonthlyUsd }: EmailJob): EmailContent {
  const saving = currentMonthlyUsd - optimisedMonthlyUsd;
  const figures = `Today: ${usd(currentMonthlyUsd)} a month. After the changes: ${usd(optimisedMonthlyUsd)} a month.`;
  const { subject, opening } = {
    save: {
      subject: saving >= 50 ? `Your report: save ${usd(saving)} a month on LLMs` : "Your CostLens report",
      opening: "Here is the report you saved.",
    },
    call: {
      subject: "Your call with Meterline",
      opening: "Thanks for asking for a call. We’ll reply to this address to find a time. This is the report we’ll go through.",
    },
    price_alert: {
      subject: "We’ll tell you if prices change this report",
      opening: "Your setup is already in good shape. If a provider’s price change makes a cheaper option worth it, we’ll email you.",
    },
  }[intent];
  const estimate = "These figures are estimates from published prices. Test a cheaper model on your own prompts before you switch.";
  const why = "Someone entered this address on CostLens. If it wasn’t you, ignore this email and nothing else will happen.";

  const paragraph = (text: string) => `<p style="margin:0 0 16px">${text}</p>`;
  return {
    subject,
    text: [opening, figures, `Open the report: ${reportUrl}`, estimate, why].join("\n\n"),
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#fff;color:#10312b;font:16px/1.5 Arial,sans-serif"><div style="max-width:560px">${[
      paragraph(opening),
      paragraph(`<strong>${figures}</strong>`),
      `<p style="margin:0 0 24px"><a href="${reportUrl}" style="display:inline-block;padding:14px 20px;background:#10312b;color:#fff;font-weight:bold;text-decoration:none">Open the report</a></p>`,
      paragraph(estimate),
      `<p style="margin:0;color:#47615a;font-size:14px">${why}</p>`,
    ].join("")}</div></body></html>`,
  };
}
