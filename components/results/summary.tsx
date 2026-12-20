import { useMoney } from "@/components/currency/currency-store";
import { RateNote } from "@/components/currency/rate-note";
import type { CostReport } from "@/lib/engine/types";

export const RESULTS_HEADING_ID = "results";

export function ResultsSummary({ report }: { report: CostReport }) {
  const money = useMoney();
  const efficient = report.verdict === "already_efficient";
  const advice = !efficient
    ? `That’s ${money(report.annualSaving)} a year, estimated from published prices. Test a cheaper model on your own prompts before you switch.`
    : report.saving < 1
      ? "None of the changes we checked would make a real difference to your bill."
      : `We found ${money(report.saving)} a month to save, which isn’t worth the work of switching.`;

  return (
    <section aria-labelledby={RESULTS_HEADING_ID} className="mt-12 border-t-2 border-ink pt-8">
      <h2 id={RESULTS_HEADING_ID} tabIndex={-1} className="display scroll-mt-8 text-3xl sm:text-4xl">
        {efficient ? "Your setup is already efficient" : `You could save ${money(report.saving)} a month`}
      </h2>
      <dl className="mt-6 grid max-w-2xl gap-x-10 sm:grid-cols-2">
        {[
          ["Monthly bill today", report.monthlyCostToday],
          ["What it could be", report.monthlyCostAfter],
        ].map(([label, amount]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-b border-ledger-line py-3">
            <dt>{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{money(amount as number)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 max-w-prose text-ink-soft">{advice}</p>
      <RateNote />
    </section>
  );
}
