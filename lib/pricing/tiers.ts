import type { TaskType } from "@/lib/contracts";
import type { Tier, TierPlacement } from "./types";

/** The reasoning behind these rules is in MODEL_TIERS.md. */

export const SCORES_CHECKED_ON = "2026-12-20";

/** Artificial Analysis Intelligence Index and Coding Agent Index, each model at its highest effort. */
export const SCORES: Record<string, { general: number; coding: number }> = {
  "claude-fable-5-2": { general: 62, coding: 58 },
  "gpt-6.3-astra": { general: 61, coding: 55 },
  "gemini-4-neon": { general: 59, coding: 59 },
  "claude-opus-5-5": { general: 55, coding: 58 },
  "gemini-4-carbon": { general: 55, coding: 55 },
  "gemini-helium": { general: 55, coding: 50 },
  "gpt-6.2-sol": { general: 54, coding: 50 },
  "claude-sonnet-5-5": { general: 52, coding: 56 },
  "gemini-4-hydrogen": { general: 50, coding: 52 },
  "gpt-6.1-terra": { general: 47, coding: 49 },
  "together/kimi-k3.1-pro": { general: 43, coding: 49 },
  "deepseek-flash": { general: 38, coding: 49 },
  "together/deepseek-v4.1-flash-1214": { general: 38, coding: 49 },
  "mistral-5-flash": { general: 37, coding: 43 },
  "claude-haiku-5-5": { general: 34, coding: 30 },
  "mistral-5-nano": { general: 33, coding: 31 },
  "together/glm-5.3-flash": { general: 26, coding: 37 },
  "mistral-large-4": { general: 24, coding: 41 },
  "gpt-6-luna": { general: 24, coding: 26 },
};

type Rule = { score: "general" | "coding"; cutoffs: [tier1: number, tier2: number, tier3: number] };

/** Lowest score for each tier. Our judgement: easier tasks need a lower score. */
export const TIER_RULES: Record<TaskType, Rule> = {
  code_generation: { score: "coding", cutoffs: [55, 45, 35] },
  agentic: { score: "general", cutoffs: [55, 45, 35] },
  chat: { score: "general", cutoffs: [50, 40, 20] },
  rag_qa: { score: "general", cutoffs: [50, 30, 20] },
  summarisation: { score: "general", cutoffs: [50, 30, 20] },
  classification_extraction: { score: "general", cutoffs: [50, 30, 20] },
};

/**
 * Share of requests easy enough for a tier 3 model. RouteLLM cut cost by 35%
 * to 85% while keeping 95% of quality, so 30% stays below its weakest result.
 * Code and agents are halved, because one bad step can spoil the whole task.
 */
export const EASY_SHARE: Record<TaskType, number> = {
  chat: 0.3,
  rag_qa: 0.3,
  summarisation: 0.3,
  classification_extraction: 0.3,
  code_generation: 0.15,
  agentic: 0.15,
};

export const PLACEMENTS: TierPlacement[] = Object.entries(SCORES).flatMap(([modelId, scores]) =>
  (Object.entries(TIER_RULES) as [TaskType, Rule][]).flatMap(([task, rule]) => {
    const index = rule.cutoffs.findIndex((cutoff) => scores[rule.score] >= cutoff);
    return index === -1 ? [] : [{ modelId, task, tier: (index + 1) as Tier }];
  }),
);
