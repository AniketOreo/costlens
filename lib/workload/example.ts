import type { WorkloadLine } from "@/lib/contracts";

/** The worked example from ARCHITECTURE.md, used on the landing page and to fill in an empty form. */
export const EXAMPLE_LINE: WorkloadLine = {
  modelId: "claude-opus-5-5",
  requestsPerMonth: 200_000,
  avgInputTokens: 3000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.6,
  delayTolerantShare: 0.25,
  alreadyCaching: false,
  alreadyBatching: false,
};
