import { useState } from "react";
import { Amount } from "@/components/bill/amount";
import { LeverRow } from "@/components/bill/lever-row";
import { LEVERS, type CostReport } from "@/lib/engine/types";

/**
 * The bill for every finished workload, updated as the visitor types.
 * It sits beside the form on wide screens and is pinned to the bottom on small ones.
 */
export function RunningBill({
  report,
  waiting,
  onExample,
}: {
  report: CostReport | null;
  /** Unfinished workloads, and how many answers each still needs. */
  waiting: { position: number; missing: number }[];
  /** Absent once the visitor has entered something. */
  onExample?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const answers = (count: number) => (count === 1 ? "1 more answer" : `${count} more answers`);

  if (!report) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 lg:block">
        <h2 className="text-lg font-semibold">Your bill</h2>
        <p className="lg:mt-2">Needs {answers(Math.min(...waiting.map((line) => line.missing)))}.</p>
        {onExample && (
          <button
            type="button"
            onClick={onExample}
            className="cursor-pointer py-2 font-medium underline underline-offset-4 hover:decoration-2 lg:mt-2"
          >
            Fill in an example
          </button>
        )}
      </div>
    );
  }

  const steps = LEVERS.map((lever, index) => ({
    lever,
    today: report.monthlyCostToday,
    after: report.lines.reduce((total, line) => total + line.steps[index].monthlyCostAfter, 0),
    saving: report.lines.reduce((total, line) => total + line.steps[index].saving, 0),
  }));

  return (
    <>
      <div className="flex items-center justify-between gap-4 lg:block">
        <h2 className="text-lg font-semibold max-lg:sr-only">Your bill</h2>
        <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1 lg:mt-3 lg:block">
          <div className="flex items-baseline gap-2 lg:justify-between lg:border-b lg:border-ledger-line lg:pb-3">
            <dt className="max-lg:text-sm">Today</dt>
            <dd className="display text-lg lg:text-3xl">
              <Amount value={report.monthlyCostToday} />
            </dd>
          </div>
          <div className="flex items-baseline gap-2 lg:justify-between lg:pt-3">
            <dt className="max-lg:text-sm">Could be</dt>
            <dd className="display bg-marker px-1.5 text-lg lg:text-3xl">
              <Amount value={report.monthlyCostAfter} />
            </dd>
          </div>
        </dl>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="min-h-11 shrink-0 cursor-pointer font-medium underline underline-offset-4 lg:hidden"
        >
          {open ? "Hide" : "Show"} changes
        </button>
      </div>
      <div className={`max-lg:max-h-[55dvh] max-lg:overflow-y-auto lg:block ${open ? "" : "hidden"}`}>
        <ol className="mt-3 border-t-2 border-ink lg:mt-5">
          {steps.map((step) => (
            <LeverRow key={step.lever} {...step} />
          ))}
        </ol>
        {waiting.map(({ position, missing }) => (
          <p key={position} className="mt-3 text-sm">
            Workload {position} isn’t included yet. It needs {answers(missing)}.
          </p>
        ))}
      </div>
    </>
  );
}
