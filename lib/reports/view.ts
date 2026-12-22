import type { CostReport } from "@/lib/engine/types";
import { calculateReport } from "@/lib/engine/calculate";
import { formatMoney } from "@/lib/currency/convert";
import { CATALOG } from "@/lib/pricing/catalog";
import { pricesCheckedOn } from "@/lib/pricing/checked-on";
import type { Catalog } from "@/lib/pricing/types";
import { EXAMPLE_LINE } from "@/lib/workload/example";
import { EXAMPLE_REPORT_ID, type SharedReport } from "./shared-report";

/** Only the models a report mentions, so neither the page nor the database carries the whole price list. */
export function catalogFor({ lines }: CostReport, { models, placements }: Catalog): Catalog {
  const ids = new Set(
    lines.flatMap(({ line, recommendation, options }) => [
      line.modelId,
      recommendation.modelId,
      recommendation.easyModelId,
      ...options.flatMap((option) => [option.modelId, option.easyModelId]),
    ]),
  );
  return {
    models: models.filter((model) => ids.has(model.id)),
    placements: placements.filter((placement) => ids.has(placement.modelId)),
  };
}

export function exampleReport(): SharedReport {
  const report = calculateReport({ lines: [EXAMPLE_LINE] }, CATALOG);
  return {
    publicId: EXAMPLE_REPORT_ID,
    report,
    catalog: catalogFor(report, CATALOG),
    savedOn: null,
    pricesCheckedOn: pricesCheckedOn(CATALOG),
  };
}

/** For titles, link previews and the share image, which are always in US dollars. */
export function headline({ verdict, saving, monthlyCostToday }: CostReport): string {
  return verdict === "already_efficient"
    ? `This LLM setup is already efficient at ${formatMoney(monthlyCostToday, "USD")} a month`
    : `This LLM bill could drop by ${formatMoney(saving, "USD")} a month`;
}
