"use client";

import type { CSSProperties } from "react";
import { Amount } from "@/components/bill/amount";
import { useMoney } from "@/components/currency/currency-store";
import { RateNote } from "@/components/currency/rate-note";
import { METERLINE_DISCOUNT } from "@/lib/engine/calculate";
import type { CostReport } from "@/lib/engine/types";
import { formatDate } from "@/lib/format";
import type { Catalog } from "@/lib/pricing/types";
import { LeverChart } from "./lever-chart";
import { LineBreakdown } from "./line-breakdown";
import { Term } from "./term";

export const RESULTS_HEADING_ID = "results";

/** The full report. Pure display: everything shown comes from the report and the catalog. */
export function Results({ report, catalog }: { report: CostReport; catalog: Catalog }) {
  const money = useMoney();
  const efficient = report.verdict === "already_efficient";
  const checkedOn = catalog.models.map((model) => model.checkedOn).sort()[0];
  const discount = `${METERLINE_DISCOUNT * 100}%`;

  const figures = [
    { label: "You spend today", value: report.monthlyCostToday, unit: "a month", mark: false },
    { label: "You could spend", value: report.monthlyCostAfter, unit: "a month", mark: false },
    { label: "You could save", value: report.annualSaving, unit: "a year", mark: !efficient },
  ];

  return (
    <section aria-labelledby={RESULTS_HEADING_ID} className="mt-14">
      <div className="-mx-5 bg-ledger px-5 py-10 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-10">
        <h2 id={RESULTS_HEADING_ID} tabIndex={-1} className="rise display scroll-mt-8 text-3xl sm:text-5xl">
          {efficient ? "Your setup is already efficient" : `You could save ${money(report.saving)} a month`}
        </h2>
        <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
          {figures.map((figure, index) => (
            <div
              key={figure.label}
              style={{ "--i": index + 1 } as CSSProperties}
              className="rise border-t-2 border-ink pt-3 last:col-span-2 sm:last:col-span-1"
            >
              <dt>{figure.label}</dt>
              <dd className="mt-1">
                <span
                  style={{ "--delay": "900ms" } as CSSProperties}
                  className={`display text-3xl sm:text-4xl lg:text-5xl ${figure.mark ? "highlight px-2" : ""}`}
                >
                  <Amount value={figure.value} from={0} />
                </span>
                <span className="mt-1 block text-ink-soft">{figure.unit}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p style={{ "--i": 4 } as CSSProperties} className="rise mt-8 max-w-prose text-lg">
          {efficient
            ? report.saving < 1
              ? "None of the changes we checked would make a real difference to your bill, so we won’t suggest any."
              : `We found ${money(report.saving)} a month, which isn’t worth the work of switching. Your bill is in good shape.`
            : "Estimated from published prices. Test a cheaper model on a sample of your own prompts before you switch."}
        </p>
      </div>

      {report.verdict === "consultation" && (
        <div className="mt-8 border-2 border-ink p-6 sm:p-8">
          <h3 className="display text-2xl sm:text-3xl">Meterline can make these changes</h3>
          <p className="mt-3 max-w-prose text-lg">
            Meterline runs a <Term name="gateway">gateway</Term> that sends each request to the cheapest model that can handle it, and sells
            model access at a {discount} discount. On top of the changes below, that would take your bill to{" "}
            <strong className="bg-marker px-1">{money(report.meterline.monthlyCostAfter)} a month</strong>.
          </p>
        </div>
      )}
      {report.verdict === "savings" && (
        <p className="mt-6 max-w-prose">
          Meterline’s <Term name="gateway">gateway</Term> can make these changes for you, and its {discount} discount would save another{" "}
          {money(report.meterline.saving)} a month.
        </p>
      )}

      {!efficient && <LeverChart report={report} />}

      <div className="mt-14">
        <h2 className="display text-2xl sm:text-3xl">{report.lines.length === 1 ? "Your workload" : "Each workload"}</h2>
        <div className="mt-6 space-y-12">
          {report.lines.map((result, index) => (
            <LineBreakdown key={index} result={result} position={index + 1} catalog={catalog} />
          ))}
        </div>
      </div>

      <div className="mt-14 border-t-2 border-ink pt-6">
        <h2 className="text-xl font-semibold">What this estimate can’t know</h2>
        <ul className="mt-4 max-w-prose list-disc space-y-2 pl-5">
          <li>
            How a cheaper model does on your prompts. Tiers come from public{" "}
            <Term name="benchmark">benchmark scores</Term>, not your task.
          </li>
          <li>
            Whether another model uses more or fewer <Term name="tokens">tokens</Term> for the same text. We assume the
            same number.
          </li>
          <li>
            How your requests arrive. <Term name="caching">Caching</Term> assumes a steady flow and one shared opening,
            and we count no cache discount inside a <Term name="batch">batch</Term>.
          </li>
          <li>
            Prices after {formatDate(checkedOn)}, when we last checked each provider’s page.
            {!efficient && " Meterline’s discount is not in the figures above."}
          </li>
        </ul>
        <RateNote />
      </div>
    </section>
  );
}
