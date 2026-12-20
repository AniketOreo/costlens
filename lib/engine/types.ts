import type { WorkloadLine } from "@/lib/contracts";

/** Applied in this order. Each is priced on the bill the previous one left. */
export const LEVERS = ["downgrade", "routing", "batch", "caching"] as const;
export type Lever = (typeof LEVERS)[number];

/** All amounts are USD per month and unrounded. */
export type LeverStep = {
  lever: Lever;
  monthlyCostAfter: number;
  saving: number;
};

export type LineResult = {
  line: WorkloadLine;
  monthlyCostToday: number;
  monthlyCostAfter: number;
  saving: number;
  /** One per lever, in order. A saving of 0 means the lever doesn't apply. */
  steps: LeverStep[];
  recommendation: {
    modelId: string;
    /** A cheaper model for the easy requests, if splitting them saves money. */
    easyModelId: string | null;
    easyShare: number;
  };
};

/**
 * - `already_efficient`: under $50 a month to save, so say so.
 * - `savings`: the normal results page.
 * - `consultation`: over $1,000 a month, so offer a call.
 */
export type Verdict = "already_efficient" | "savings" | "consultation";

export type CostReport = {
  lines: LineResult[];
  monthlyCostToday: number;
  monthlyCostAfter: number;
  /** Excludes Meterline's discount, and so do `annualSaving` and `verdict`. */
  saving: number;
  annualSaving: number;
  verdict: Verdict;
  meterline: { monthlyCostAfter: number; saving: number };
};
