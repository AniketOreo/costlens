import { useState, useSyncExternalStore } from "react";
import { Amount } from "@/components/bill/amount";
import { LeverRow } from "@/components/bill/lever-row";
import { RateNote } from "@/components/currency/rate-note";
import { LEVERS, type CostReport } from "@/lib/engine/types";

/** The same width as Tailwind's `lg`, where the bill moves beside the form. */
const WIDE = "(min-width: 64rem)";
const useIsWide = () =>
  useSyncExternalStore(
    (notify) => {
      const query = matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => matchMedia(WIDE).matches,
    () => false,
  );

/**
 * The bill for every finished workload, updated as the visitor types.
 * It sits beside the form on wide screens and is pinned to the bottom on small ones.
 */
export function RunningBill({
  report,
  waiting,
}: {
  report: CostReport | null;
  /** Unfinished workloads, and how many answers each still needs. */
  waiting: { position: number; missing: number }[];
}) {
  // Starts open where there is room for it, until the visitor chooses.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const isWide = useIsWide();
  const open = chosen ?? isWide;
  const answers = (count: number) => (count === 1 ? "1 more answer" : `${count} more answers`);

  if (!report) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 lg:block">
        <h2 className="text-lg font-semibold">Your bill</h2>
        <p className="lg:mt-2">Needs {answers(Math.min(...waiting.map((line) => line.missing)))}.</p>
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
          onClick={() => setChosen(!open)}
          className="min-h-11 shrink-0 cursor-pointer border border-ink bg-white px-4 font-medium transition-colors hover:bg-ink hover:text-white active:bg-ink-soft lg:mt-5 lg:w-full"
        >
          {open ? "Hide" : "Show"} changes
        </button>
      </div>
      <div hidden={!open}
        className="transition-opacity duration-200 max-lg:max-h-[55dvh] max-lg:overflow-y-auto starting:opacity-0">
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
        <RateNote />
      </div>
    </>
  );
}
