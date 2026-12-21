"use client";

import { LEVER_LABELS } from "@/components/bill/lever-row";
import { useMoney } from "@/components/currency/currency-store";
import type { CSSProperties } from "react";
import { leverTotals } from "@/lib/engine/calculate";
import type { CostReport, Lever } from "@/lib/engine/types";
import { Glossed } from "./term";
import { useReveal } from "./use-reveal";

const SHORT_LABELS: Record<Lever, string> = {
  downgrade: "Switch",
  routing: "Split",
  batch: "Batch",
  caching: "Cache",
};

/** Below this share of the bill, a part of the bar is too narrow for its label. The list below gives every figure. */
const LABEL_MIN_SHARE = 0.12;

/** Today's bill as one bar: the part each lever removes, then what is left to pay. */
export function LeverChart({ report }: { report: CostReport }) {
  const money = useMoney();
  const ref = useReveal<HTMLElement>();
  const totals = leverTotals(report).filter((total) => total.saving > 0.005);
  const share = (amount: number) => (report.monthlyCostToday > 0 ? amount / report.monthlyCostToday : 0);
  const parts = [
    ...totals.map((total) => ({ key: total.lever, label: SHORT_LABELS[total.lever], amount: total.saving, left: false })),
    { key: "left", label: "Left to pay", amount: report.monthlyCostAfter, left: true },
  ];

  return (
    <section ref={ref} data-reveal aria-labelledby="levers-heading" className="mt-14">
      <h2 id="levers-heading" className="display text-2xl sm:text-3xl">
        Where the saving comes from
      </h2>
      <p className="mt-3 max-w-prose text-ink-soft">
        Each change is priced on the bill the one before it left, so the parts add up to the whole saving.
      </p>
      <div aria-hidden="true" className="draw mt-6 flex h-16 border border-ink">
        {parts.map((part) => (
          <div
            key={part.key}
            style={{ width: `${share(part.amount) * 100}%` }}
            className={`grid min-w-0 place-content-center overflow-hidden border-r-2 border-white text-center text-sm leading-tight font-semibold last:border-r-0 ${part.left ? "bg-ink text-white" : "bg-marker"}`}
          >
            {share(part.amount) >= LABEL_MIN_SHARE && (
              <>
                <span>{part.label}</span>
                <span className="tabular-nums">{money(part.amount)}</span>
              </>
            )}
          </div>
        ))}
      </div>
      <ol className="mt-6">
        {totals.map((total, index) => (
          <li
            key={total.lever}
            style={{ "--i": index + 4 } as CSSProperties}
            className="rise flex items-baseline justify-between gap-6 border-b border-ledger-line py-3"
          >
            <span>
              <Glossed text={LEVER_LABELS[total.lever]} only={["routing", "batch", "caching"]} />
            </span>
            <span className="shrink-0 text-right font-semibold tabular-nums">
              −{money(total.saving)}
              <span className="block text-sm font-normal text-ink-soft">
                {Math.round((total.saving / report.saving) * 100)}% of the saving
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
