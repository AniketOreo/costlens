"use client";

import type { CSSProperties } from "react";
import { useMoney } from "@/components/currency/currency-store";
import type { LineResult, ModelOption } from "@/lib/engine/types";
import { PROVIDER_NAMES } from "@/lib/pricing/providers";
import type { Catalog } from "@/lib/pricing/types";
import { changesFor, lineReason, modelById, TIER_NAMES, usageSentence } from "@/lib/results/explain";
import { TASK_LABELS } from "@/lib/workload/labels";
import { AllModels } from "./all-models";
import { Glossed, Term } from "./term";
import { useReveal } from "./use-reveal";

/** Differences under a cent are noise from rounding. */
const SAME = 0.005;

/** One workload: what it costs, what to change, what that saves, and the next best options. */
export function LineBreakdown({
  result,
  position,
  catalog,
  showUsage = false,
}: {
  result: LineResult;
  position: number;
  catalog: Catalog;
  /** For readers who can't see the form the numbers came from. */
  showUsage?: boolean;
}) {
  const money = useMoney();
  const { line } = result;
  const current = modelById(catalog, line.modelId);
  const changes = changesFor(result, catalog);
  const perThousand = (monthlyCost: number) => (monthlyCost / line.requestsPerMonth) * 1000;
  // Under a cent it would round to nothing.
  const showUnitCost = perThousand(result.monthlyCostAfter) >= 0.01;
  const headingId = `line-${position}-heading`;
  const ref = useReveal<HTMLElement>();

  return (
    <section ref={ref} data-reveal aria-labelledby={headingId} className="border-t-2 border-ink pt-6">
      <h3 id={headingId} className="text-xl font-semibold">
        Workload {position}: {TASK_LABELS[line.taskType]} on {current.name}
      </h3>
      {showUsage && <p className="mt-2 max-w-prose">{usageSentence(line)}</p>}

      <div className="mt-5 grid gap-px bg-ledger-line sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="bg-white py-3 sm:pr-5">
          <p className="text-sm text-ink-soft">Today</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{money(result.monthlyCostToday)}</p>
          <p className="text-sm">a month on {current.name}</p>
          {showUnitCost && (
            <p className="mt-1 text-sm text-ink-soft">{money(perThousand(result.monthlyCostToday))} per 1,000 requests</p>
          )}
        </div>
        <div className="bg-white py-3 sm:px-5">
          <p className="text-sm text-ink-soft">{changes.length ? "Change" : "No change"}</p>
          {changes.length ? (
            <ol className="mt-1 list-decimal space-y-1 pl-5">
              {changes.map((change, index) => (
                <li key={change} style={{ "--i": index } as CSSProperties} className="rise">
                  <Glossed text={change} only={["routing", "batch", "caching"]} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-1">Keep what you have.</p>
          )}
        </div>
        <div className="bg-white py-3 sm:pl-5">
          <p className="text-sm text-ink-soft">Saves</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            <span
              style={{ "--delay": "450ms" } as CSSProperties}
              className={result.saving > SAME ? "highlight px-1.5" : ""}
            >
              {money(result.saving)}
            </span>
          </p>
          <p className="text-sm">a month, leaving {money(result.monthlyCostAfter)}</p>
          {showUnitCost && result.saving > SAME && (
            <p className="mt-1 text-sm text-ink-soft">
              {money(perThousand(result.monthlyCostAfter))} per 1,000 requests
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 max-w-prose">
        <Glossed text={lineReason(result, catalog)} />
      </p>

      <OptionsTable result={result} catalog={catalog} caption={`Best options for workload ${position}`} />
      {/* A saved report keeps only the models it mentions, so there is no full list to compare. */}
      {!showUsage && <AllModels result={result} catalog={catalog} position={position} />}
    </section>
  );
}

function OptionsTable({ result, catalog, caption }: { result: LineResult; catalog: Catalog; caption: string }) {
  const money = useMoney();
  const { line, options } = result;
  const best = options[0];
  const provider = (option: ModelOption) => modelById(catalog, option.modelId).provider;

  function tradeOff(option: ModelOption, index: number): string {
    if (index === 0) {
      return option.modelId === line.modelId
        ? "Lowest bill that meets your quality bar, on the model you use today."
        : "Lowest bill that meets your quality bar.";
    }
    const extra = option.monthlyCostAfter - best.monthlyCostAfter;
    const gains = [
      option.tier !== null && best.tier !== null && option.tier < best.tier && "is rated a tier higher",
      option.modelId === line.modelId
        ? "needs no switch"
        : provider(option) === modelById(catalog, line.modelId).provider &&
          provider(best) !== provider(option) &&
          `keeps you with ${PROVIDER_NAMES[provider(option)]}`,
    ].filter(Boolean);
    const cost = extra < SAME ? "Same bill" : `${money(extra)} a month more`;
    if (gains.length) return `${cost}, but it ${gains.join(" and ")}.`;
    const tier = option.tier === best.tier ? "the same tier" : "a lower tier";
    return extra < SAME ? `Same bill, at ${tier}.` : `${cost}, at ${tier}.`;
  }

  return (
    <div className="mt-6">
      <table className="w-full border-collapse text-left max-sm:block">
        <caption className="mb-2 text-left font-semibold max-sm:block">{caption}</caption>
        <thead className="max-sm:sr-only">
          <tr className="border-b-2 border-ink text-sm text-ink-soft">
            <th scope="col" className="py-2 pr-4 font-medium">Model</th>
            <th scope="col" className="py-2 pr-4 font-medium">
              <Term name="tier">Quality tier</Term> for this task
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Monthly <Term name="finalBill">bill after changes</Term>
            </th>
            <th scope="col" className="py-2 font-medium">Trade-off</th>
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {options.map((option, index) => (
            <tr key={option.modelId} className={`border-b border-ledger-line align-top max-sm:block max-sm:py-2 ${index === 0 ? "bg-ledger" : ""}`}>
              <th scope="row" className="py-3 pr-4 pl-2 font-semibold max-sm:block max-sm:py-1">
                {modelById(catalog, option.modelId).name}
                {option.easyModelId && (
                  <span className="block text-sm font-normal text-ink-soft">
                    with {modelById(catalog, option.easyModelId).name} for easy requests
                  </span>
                )}
              </th>
              <td data-label="Quality tier" className="py-3 pr-4 max-sm:flex max-sm:gap-3 max-sm:py-1 max-sm:pl-2 max-sm:text-left max-sm:before:w-28 max-sm:before:shrink-0 max-sm:before:font-normal max-sm:before:text-ink-soft max-sm:before:content-[attr(data-label)]">
                {option.tier === null ? "Not rated" : `${option.tier}, ${TIER_NAMES[option.tier]}`}
              </td>
              <td data-label="Monthly bill" className="py-3 pr-4 text-right font-semibold tabular-nums max-sm:flex max-sm:gap-3 max-sm:py-1 max-sm:pl-2 max-sm:text-left max-sm:before:w-28 max-sm:before:shrink-0 max-sm:before:font-normal max-sm:before:text-ink-soft max-sm:before:content-[attr(data-label)]">{money(option.monthlyCostAfter)}</td>
              <td data-label="Trade-off" className="py-3 pr-2 max-sm:flex max-sm:gap-3 max-sm:py-1 max-sm:pl-2 max-sm:text-left max-sm:before:w-28 max-sm:before:shrink-0 max-sm:before:font-normal max-sm:before:text-ink-soft max-sm:before:content-[attr(data-label)]">{tradeOff(option, index)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {options.length < 3 && (
        <p className="mt-2 text-sm text-ink-soft">
          {options.length === 1 ? "No other model" : "Only these models"} meet your quality bar for less than you pay
          today.
        </p>
      )}
    </div>
  );
}
