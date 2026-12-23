import type { WorkloadLine } from "@/lib/contracts";
import type { Tier } from "@/lib/pricing/types";

/** Applied in this order. Each is priced on the bill the previous one left. */
export const LEVERS = ["downgrade", "routing", "batch", "caching"] as const;
export type Lever = (typeof LEVERS)[number];

/** All amounts are USD per month and unrounded. */
export type LeverStep = {
  lever: Lever;
  monthlyCostAfter: number;
  saving: number;
};

/** One model the line could run on, priced with every saving it allows. */
export type ModelOption = {
  modelId: string;
  /** The small model that takes the easy requests, if splitting saves money. */
  easyModelId: string | null;
  monthlyCostAfter: number;
  /** For this line's task. Null for a model we don't rate. */
  tier: Tier | null;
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
  /** Up to three different main models, lowest final bill first. The first is the recommendation. */
  options: ModelOption[];
};

/** Why a model is or isn't suggested for a line. Only `current` and `suitable` can be recommended. */
export type Fit =
  | "current"
  | "suitable"
  /** Good enough, but a plain switch to it would raise the bill. */
  | "dearer"
  | "below_quality"
  | "older"
  | "retiring"
  | "prompt_too_long";

export type ComparedModel = {
  modelId: string;
  /** For this line's task. Null for a model we don't rate. */
  tier: Tier | null;
  fit: Fit;
  /** The bill after changing the model and nothing else, and after every change. Null if the prompt is too long for it. */
  costs: { switchOnly: number; afterChanges: number } | null;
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
