"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Amount } from "@/components/bill/amount";
import { LeverRow } from "@/components/bill/lever-row";
import { Slider } from "@/components/bill/slider";
import { RateNote } from "@/components/currency/rate-note";
import type { WorkloadLine } from "@/lib/contracts";
import { calculateReport } from "@/lib/engine/calculate";
import { formatCount } from "@/lib/format";
import { CATALOG } from "@/lib/pricing/catalog";
import { EXAMPLE_LINE } from "@/lib/workload/example";

const VOLUMES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].map((thousands) => thousands * 1000);
const START_MODELS = CATALOG.models.filter((model) => model.recommendable && model.size === "flagship");
const nameOf = (id: string) => CATALOG.models.find((model) => model.id === id)!.name;
const percent = (share: number) => `${Math.round(share * 100)}%`;

export function LiveBill() {
  const router = useRouter();
  const [line, setLine] = useState(EXAMPLE_LINE);
  const set = (changes: Partial<WorkloadLine>) => setLine({ ...line, ...changes });

  const [bill] = calculateReport({ lines: [line] }, CATALOG).lines;
  const { modelId, easyModelId, easyShare } = bill.recommendation;
  const [downgrade, routing, batch, caching] = bill.steps.map((step) => ({
    lever: step.lever,
    today: bill.monthlyCostToday,
    after: step.monthlyCostAfter,
    saving: step.saving,
  }));

  async function openInCalculator() {
    // Loaded on demand, because most visitors to this page never need it.
    const { offerLine } = await import("@/components/workload/draft-store");
    if (offerLine(line)) router.push("/calculator");
  }

  return (
    <section aria-label="Try an example bill">
      <div className="grid gap-x-6 gap-y-4 border-b-2 border-ink pb-5 sm:grid-cols-2">
        <label className="font-medium">
          A support chat on
          <select
            className="select mt-1.5 w-full border border-ink bg-white py-2.5 pr-10 pl-3 font-normal"
            value={line.modelId}
            onChange={(event) => set({ modelId: event.target.value })}
          >
            {START_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <p className="flex flex-wrap justify-between gap-x-3 font-medium">
            <span>Requests a month</span>
            <span className="tabular-nums">{formatCount(line.requestsPerMonth)}</span>
          </p>
          <Slider
            label="Requests a month"
            max={VOLUMES.length - 1}
            value={VOLUMES.indexOf(line.requestsPerMonth)}
            valueText={formatCount(line.requestsPerMonth)}
            onChange={(index) => set({ requestsPerMonth: VOLUMES[index] })}
          />
        </div>
      </div>

      {/* Both totals sit next to the controls, so a change is seen without scrolling. */}
      <dl className="flex flex-wrap gap-x-6 gap-y-4 border-b-2 border-ink py-4 *:min-w-fit *:flex-1">
        <div>
          <dt className="font-medium">Monthly bill today</dt>
          <dd className="display mt-2 text-3xl sm:text-4xl">
            <Amount value={bill.monthlyCostToday} />
          </dd>
        </div>
        <div>
          <dt className="font-medium">What it could be</dt>
          <dd className="display mt-2 w-fit bg-marker px-2 text-3xl sm:text-4xl">
            <Amount value={bill.monthlyCostAfter} />
          </dd>
        </div>
      </dl>
      <ol>
        <LeverRow {...downgrade}>
          <p className="mt-2 text-sm text-ink-soft">
            {modelId === line.modelId ? "Already a good choice for this task." : `Moves to ${nameOf(modelId)}.`}
          </p>
        </LeverRow>
        <LeverRow {...routing}>
          <p className="mt-2 text-sm text-ink-soft">
            {easyModelId ? `${percent(easyShare)} of requests go to ${nameOf(easyModelId)}.` : "No cheaper model to send them to."}
          </p>
        </LeverRow>
        <LeverRow {...batch}>
          <div className="mt-1 grid items-center gap-x-4 sm:grid-cols-[1fr_9rem]">
            <Slider
              label="Requests that can wait"
              max={100}
              step={5}
              value={Math.round(line.delayTolerantShare * 100)}
              valueText={percent(line.delayTolerantShare)}
              onChange={(value) => set({ delayTolerantShare: value / 100 })}
            />
            <span className="text-sm text-ink-soft tabular-nums">{percent(line.delayTolerantShare)} can wait a day</span>
          </div>
        </LeverRow>
        <LeverRow {...caching}>
          <div className="mt-1 grid items-center gap-x-4 sm:grid-cols-[1fr_9rem]">
            <Slider
              label="Prompt that repeats"
              max={100}
              step={5}
              value={Math.round(line.repeatedPrefixShare * 100)}
              valueText={percent(line.repeatedPrefixShare)}
              onChange={(value) => set({ repeatedPrefixShare: value / 100 })}
            />
            <span className="text-sm text-ink-soft tabular-nums">{percent(line.repeatedPrefixShare)} repeats</span>
          </div>
        </LeverRow>
      </ol>
      <p className="mt-4 max-w-prose text-sm text-ink-soft">
        An example with 3,000 tokens in and 400 out per request, where good enough is fine. It uses each provider’s
        published prices from 20 December 2026.
      </p>
      <RateNote />
      <button
        type="button"
        onClick={openInCalculator}
        className="mt-5 min-h-12 w-full cursor-pointer border border-ink bg-white px-5 py-2 font-semibold transition-colors hover:bg-ink hover:text-white active:bg-ink-soft sm:w-auto"
      >
        Open these numbers in the calculator
      </button>
    </section>
  );
}
