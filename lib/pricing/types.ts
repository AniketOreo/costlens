import type { TaskType } from "@/lib/contracts";

export type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "together";

/**
 * USD per 1M tokens. Null means the provider publishes no such price, so that
 * saving is unavailable. It never means free.
 */
export type PriceBand = {
  /** Longest prompt this band covers. Null means no limit. */
  maxPromptTokens: number | null;
  input: number;
  output: number;
  cacheRead: number | null;
  /** Full price of tokens stored in the cache. Equals `input` where storing costs nothing extra. */
  cacheWrite: number | null;
  batchInput: number | null;
  batchOutput: number | null;
};

export type CacheRules = {
  /** Shortest repeated prefix the provider will cache. */
  minTokens: number;
  ttlMinutes: number;
  /** True when the provider caches without being asked. */
  automatic: boolean;
};

export type CatalogModel = {
  id: string;
  provider: Provider;
  name: string;
  size: "flagship" | "mid" | "small";
  /** False for older models that people still use but we shouldn't suggest. */
  recommendable: boolean;
  /** Announced shutdown date. A model with one is never recommended. */
  retiresOn: string | null;
  maxInputTokens: number;
  /** Shortest prompts first. */
  bands: PriceBand[];
  /**
   * Cheaper hours, if the provider has them. Used only when this is the
   * visitor's current model, so that we understate savings, not overstate them.
   */
  offPeakBands: PriceBand[] | null;
  cache: CacheRules | null;
  sourceUrl: string;
  /** YYYY-MM-DD */
  checkedOn: string;
};

export type Tier = 1 | 2 | 3;

export type TierPlacement = {
  modelId: string;
  task: TaskType;
  /** 1 is frontier. */
  tier: Tier;
};

export type Catalog = { models: CatalogModel[]; placements: TierPlacement[] };
