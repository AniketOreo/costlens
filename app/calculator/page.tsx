import type { Metadata } from "next";
import { WorkloadForm } from "@/components/workload/workload-form";
import { formatDate } from "@/lib/format";
import { CATALOG } from "@/lib/pricing/catalog";
import { pricesCheckedOn } from "@/lib/pricing/checked-on";

export const metadata: Metadata = { title: "Calculator" };

export default function CalculatorPage() {
  return (
    <>
      <div className="bg-ledger">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-12 sm:px-8 lg:pt-12">
          <h1 className="display text-4xl sm:text-5xl">Work out your savings</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed">
            Add a workload for each job you run on an LLM, such as a support chat or a nightly summary. Your
            entries are saved in this browser only.
          </p>
          <p className="mt-4 text-ink-soft">
            Compares {CATALOG.models.length} models from {new Set(CATALOG.models.map((model) => model.provider)).size}{" "}
            providers. Prices checked on {formatDate(pricesCheckedOn(CATALOG))}.
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <WorkloadForm intake={process.env.INTAKE_ENABLED === "true"} />
      </div>
    </>
  );
}
