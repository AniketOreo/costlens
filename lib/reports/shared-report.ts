import type { CostReport } from "@/lib/engine/types";
import type { Catalog } from "@/lib/pricing/types";

/** What a public report page may show. Leads live in another table, and nothing here can name anyone. */
export type SharedReport = {
  publicId: string;
  report: CostReport;
  /** The models it mentions, with their prices and tiers on the day it was made. */
  catalog: Catalog;
  /** Null for the example, which nobody saved. */
  savedOn: string | null;
  pricesCheckedOn: string;
};

/** A real calculation at a fixed address, so there is always one report to look at, even with no database. */
export const EXAMPLE_REPORT_ID = "example";
