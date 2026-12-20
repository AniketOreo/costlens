/** Applied in this order. Each is priced on the bill the previous one left. */
export const LEVERS = ["downgrade", "routing", "batch", "caching"] as const;
export type Lever = (typeof LEVERS)[number];

export type LeverStep = {
  lever: Lever;
  monthlyCostAfter: number;
  saving: number;
};
