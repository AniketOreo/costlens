import type { TaskType } from "@/lib/contracts";

export type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "together";

/**
 * USD per 1M tokens. Null means the provider publishes no such price, so that
 * saving is unavailable. It never means free.
 */
export type PriceBand = {
  /** Upper prompt length for this band. Null means no limit. */
  maxPromptTokens: number | null;
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  batchInput: number | null;
  batchOutput: number | null;
};

export type CatalogModel = {
  id: string;
  provider: Provider;
  name: string;
  size: "flagship" | "mid" | "small";
  /** False for older models that people still use but we shouldn't suggest. */
  recommendable: boolean;
  bands: PriceBand[];
  cache: { minTokens: number; ttlMinutes: number; automatic: boolean } | null;
  sourceUrl: string;
  /** YYYY-MM-DD */
  checkedOn: string;
};

export type TierPlacement = {
  modelId: string;
  task: TaskType;
  /** 1 is frontier. */
  tier: 1 | 2 | 3;
  evidenceUrl: string;
  /** Filled in where the evidence alone didn't settle the tier. */
  judgement: string | null;
};
