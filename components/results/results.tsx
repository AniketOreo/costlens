"use client";

import Link from "next/link";
import { useSyncExternalStore, type CSSProperties } from "react";
import { Amount } from "@/components/bill/amount";
import { useMoney } from "@/components/currency/currency-store";
import { RateNote } from "@/components/currency/rate-note";
import { KeepReport } from "@/components/sharing/keep-report";
import { LeadForm } from "@/components/sharing/lead-form";
import { saveReport } from "@/components/sharing/requests";
import { CopyLink } from "@/components/sharing/share-link";
import { METERLINE_DISCOUNT } from "@/lib/engine/calculate";
import type { CostReport } from "@/lib/engine/types";
import { formatDate } from "@/lib/format";
import { pricesCheckedOn } from "@/lib/pricing/checked-on";
import type { Catalog } from "@/lib/pricing/types";
import { EXAMPLE_REPORT_ID, type SharedReport } from "@/lib/reports/shared-report";
import { LeverChart } from "./lever-chart";
import { LineBreakdown } from "./line-breakdown";
import { Term } from "./term";

export const RESULTS_HEADING_ID = "results";

/**
 * The full report. Every figure comes from the report and the catalog. `shared` is set on a report's public
 * page, where the reader may not be the person who made it.
 */
export function Results({
  report,
  catalog,
  shared,
}: {
  report: CostReport;
  catalog: Catalog;
  shared?: Omit<SharedReport, "report" | "catalog">;
}) {
  const money = useMoney();
  const efficient = report.verdict === "already_efficient";
  const checkedOn = shared?.pricesCheckedOn ?? pricesCheckedOn(catalog);
  const workload = { lines: report.lines.map((result) => result.line) };
  const example = shared?.publicId === EXAMPLE_REPORT_ID;
  const Heading = shared ? "h1" : "h2";
  const discount = `${METERLINE_DISCOUNT * 100}%`;

  const labels = shared
    ? ["Bill today", "Bill after the changes", "Saving"]
    : ["You spend today", "You could spend", "You could save"];
  const figures = [
    { label: labels[0], value: report.monthlyCostToday, unit: "a month", mark: false },
    { label: labels[1], value: report.monthlyCostAfter, unit: "a month", mark: false },
    { label: labels[2], value: report.annualSaving, unit: "a year", mark: !efficient },
  ];

  return (
    <section aria-labelledby={RESULTS_HEADING_ID} className={shared ? "" : "mt-14"}>
      {/* On its own page the green runs to the window's edges, like the header above it. */}
      <div
        className={
          shared
            ? "bg-ledger pt-8 pb-12 shadow-[0_0_0_100vmax_var(--color-ledger)] [clip-path:inset(0_-100vmax)] lg:pt-12"
            : "-mx-5 bg-ledger px-5 py-10 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-10"
        }
      >
        <Heading id={RESULTS_HEADING_ID} tabIndex={-1} className="rise display scroll-mt-12 text-3xl sm:text-5xl">
          {shared
            ? efficient
              ? "This setup is already efficient"
              : `This bill could drop by ${money(report.saving)} a month`
            : efficient
              ? "Your setup is already efficient"
              : `You could save ${money(report.saving)} a month`}
        </Heading>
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
        <div style={{ "--i": 5 } as CSSProperties} className="rise mt-8">
          {shared ? (
            <SharedActions shared={shared} example={example} />
          ) : (
            // A changed workload is a different report, so its link and its form start again.
            <KeepReport key={JSON.stringify(workload)} workload={workload} efficient={efficient} />
          )}
        </div>
      </div>

      {report.verdict === "consultation" && (
        <div className={`mt-8 grid gap-8 border-2 border-ink p-6 sm:p-8 lg:gap-12 ${example ? "" : "lg:grid-cols-2"}`}>
          <div>
            <h2 className="display text-2xl sm:text-3xl">Meterline can make these changes</h2>
            <p className="mt-3 max-w-prose text-lg">
              Meterline runs a <Term name="gateway">gateway</Term> that sends each request to the cheapest model that can
              handle it, and sells model access at a {discount} discount. On top of the changes below, that would take{" "}
              {shared ? "the" : "your"} bill to{" "}
              <strong className="bg-marker px-1">{money(report.meterline.monthlyCostAfter)} a month</strong>.
            </p>
          </div>
          {!example && (
            <LeadForm
              intent="call"
              getPublicId={async () => shared?.publicId ?? (await saveReport(workload)).publicId}
              button="Ask for a call"
              done={(email) => `Thanks. We’ll write to ${email} to find a time.`}
              askDetails
            />
          )}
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
        <h2 className="display text-2xl sm:text-3xl">{report.lines.length > 1 ? "Each workload" : shared ? "The workload" : "Your workload"}</h2>
        <div className="mt-6 space-y-12">
          {report.lines.map((result, index) => (
            <LineBreakdown key={index} result={result} position={index + 1} catalog={catalog} showUsage={!!shared} />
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

/** On a public report: how to pass it on, and how to make your own. */
function SharedActions({ shared, example }: { shared: Omit<SharedReport, "report" | "catalog">; example: boolean }) {
  const path = `/report/${shared.publicId}`;
  const url = useSyncExternalStore(noSubscribe, () => new URL(path, location.origin).href, () => path);
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
        <Link
          href="/calculator"
          className="grid min-h-12 place-items-center bg-ink px-5 font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft"
        >
          Work out your own savings
        </Link>
        {!example && <CopyLink url={url} />}
      </div>
      <p className="mt-3 text-sm text-ink-soft">
        {shared.savedOn
          ? `Saved on ${formatDate(shared.savedOn)}. The figures stay as they were that day.`
          : "An example: a support chat on Claude Opus 5.5, worked out from our current price list."}
      </p>
    </>
  );
}

const noSubscribe = () => () => {};
