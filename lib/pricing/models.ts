import type { CacheRules, CatalogModel, PriceBand } from "./types";

/**
 * Prices copied by hand from official pages. After a change, run
 * `npm test -- -u` to rewrite PRICING_SOURCES.md, and `npm run check:prices`.
 */

const CHECKED_ON = "2026-12-20";

type Rates = {
  input: number;
  output: number;
  read?: number;
  write?: number;
  batch?: [input: number, output: number];
  upTo?: number;
};

const band = ({ input, output, read, write, batch, upTo }: Rates): PriceBand => ({
  maxPromptTokens: upTo ?? null,
  input,
  output,
  cacheRead: read ?? null,
  cacheWrite: read === undefined ? null : (write ?? input),
  batchInput: batch?.[0] ?? null,
  batchOutput: batch?.[1] ?? null,
});

type Entry = Pick<CatalogModel, "id" | "name" | "size"> & {
  rates: Rates[];
  offPeak?: Rates[];
  cache?: CacheRules | null;
  retiresOn?: string;
  /** Older, or without a current public quality score. */
  currentOnly?: true;
};

const provider = (
  defaults: Pick<CatalogModel, "provider" | "sourceUrl" | "maxInputTokens" | "cache">,
  entries: Entry[],
): CatalogModel[] =>
  entries.map(({ rates, offPeak, cache, retiresOn, currentOnly, ...model }) => ({
    ...defaults,
    ...model,
    cache: cache === undefined ? defaults.cache : cache,
    recommendable: !currentOnly && !retiresOn,
    retiresOn: retiresOn ?? null,
    bands: rates.map(band),
    offPeakBands: offPeak?.map(band) ?? null,
    checkedOn: CHECKED_ON,
  }));

// Long prompts cost more above 272,000 tokens.
const OPENAI_SHORT = 272_000;
// Older models charge nothing extra to store, and keep entries for 5 to 10 idle minutes.
const OPENAI_OLDER: CacheRules = { minTokens: 1024, ttlMinutes: 5, automatic: true };

const openai = provider(
  {
    provider: "openai",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    maxInputTokens: 922_000,
    cache: { minTokens: 1024, ttlMinutes: 30, automatic: true },
  },
  [
    {
      id: "gpt-6.3-astra", name: "GPT-6.3 Astra", size: "flagship",
      rates: [
        { upTo: OPENAI_SHORT, input: 8, output: 40, read: 0.4, write: 10, batch: [4, 20] },
        { input: 16, output: 60, read: 0.8, write: 20, batch: [8, 30] },
      ],
    },
    {
      id: "gpt-6.2-sol", name: "GPT-6.2 Sol", size: "mid",
      rates: [
        { upTo: OPENAI_SHORT, input: 2, output: 10, read: 0.1, write: 2.5, batch: [1, 5] },
        { input: 4, output: 15, read: 0.2, write: 5, batch: [2, 7.5] },
      ],
    },
    {
      id: "gpt-6.1-terra", name: "GPT-6.1 Terra", size: "mid",
      rates: [
        { upTo: OPENAI_SHORT, input: 1, output: 5, read: 0.05, write: 1.25, batch: [0.5, 2.5] },
        { input: 2, output: 7.5, read: 0.1, write: 2.5, batch: [1, 3.75] },
      ],
    },
    {
      id: "gpt-6-luna", name: "GPT-6 Luna", size: "small",
      rates: [
        { upTo: OPENAI_SHORT, input: 0.1, output: 0.5, read: 0.01, write: 0.125, batch: [0.05, 0.25] },
        { input: 0.2, output: 0.75, read: 0.02, write: 0.25, batch: [0.1, 0.375] },
      ],
    },
    {
      id: "gpt-5.5", name: "GPT-5.5", size: "flagship", currentOnly: true, cache: OPENAI_OLDER,
      rates: [
        { upTo: OPENAI_SHORT, input: 5, output: 30, read: 0.5, batch: [2.5, 15] },
        { input: 10, output: 45, read: 1, batch: [5, 22.5] },
      ],
    },
    {
      id: "gpt-5.4", name: "GPT-5.4", size: "flagship", currentOnly: true, cache: OPENAI_OLDER,
      rates: [
        { upTo: OPENAI_SHORT, input: 2.5, output: 15, read: 0.25, batch: [1.25, 7.5] },
        { input: 5, output: 22.5, read: 0.5, batch: [2.5, 11.25] },
      ],
    },
    {
      id: "gpt-5.4-mini", name: "GPT-5.4 mini", size: "small", currentOnly: true, cache: OPENAI_OLDER,
      rates: [{ input: 0.75, output: 4.5, read: 0.075, batch: [0.375, 2.25] }],
    },
    {
      id: "gpt-4.1", name: "GPT-4.1", size: "flagship", retiresOn: "2027-01-14", cache: OPENAI_OLDER,
      rates: [{ input: 2, output: 8, read: 0.5, batch: [1, 4] }],
    },
    {
      id: "gpt-4.1-mini", name: "GPT-4.1 mini", size: "small", retiresOn: "2027-01-14", cache: OPENAI_OLDER,
      rates: [{ input: 0.4, output: 1.6, read: 0.1, batch: [0.2, 0.8] }],
    },
    {
      id: "gpt-4o", name: "GPT-4o", size: "flagship", retiresOn: "2027-01-14", cache: OPENAI_OLDER,
      rates: [{ input: 2.5, output: 10, read: 1.25, batch: [1.25, 5] }],
    },
    {
      id: "gpt-4o-mini", name: "GPT-4o mini", size: "small", retiresOn: "2027-01-14", cache: OPENAI_OLDER,
      rates: [{ input: 0.15, output: 0.6, read: 0.075, batch: [0.075, 0.3] }],
    },
  ],
);

// 5-minute cache writes. Hourly writes cost more and suit fewer workloads.
const claudeCache = (minTokens: number): CacheRules => ({ minTokens, ttlMinutes: 5, automatic: false });

const anthropic = provider(
  {
    provider: "anthropic",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    maxInputTokens: 1_000_000,
    cache: claudeCache(512),
  },
  [
    {
      id: "claude-fable-5-2", name: "Claude Fable 5.2", size: "flagship",
      rates: [{ input: 8, output: 40, read: 0.2, write: 10, batch: [4, 20] }],
    },
    {
      id: "claude-opus-5-5", name: "Claude Opus 5.5", size: "flagship",
      rates: [{ input: 4, output: 20, read: 0.2, write: 5, batch: [2, 10] }],
    },
    {
      id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", size: "mid",
      rates: [{ input: 2, output: 10, read: 0.1, write: 2.5, batch: [1, 5] }],
    },
    {
      id: "claude-haiku-5-5", name: "Claude Haiku 5.5", size: "small",
      rates: [
        { upTo: 100_000, input: 0.1, output: 0.5, read: 0.01, write: 0.125, batch: [0.05, 0.25] },
        { input: 0.5, output: 2.5, read: 0.05, write: 0.625, batch: [0.25, 1.25] },
      ],
    },
    {
      id: "claude-opus-5", name: "Claude Opus 5", size: "flagship", currentOnly: true,
      rates: [{ input: 5, output: 25, read: 0.5, write: 6.25, batch: [2.5, 12.5] }],
    },
    {
      id: "claude-sonnet-5", name: "Claude Sonnet 5", size: "mid", currentOnly: true, cache: claudeCache(1024),
      rates: [{ input: 2, output: 10, read: 0.2, write: 2.5, batch: [1, 5] }],
    },
    {
      id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6", size: "mid", currentOnly: true, cache: claudeCache(1024),
      rates: [{ input: 3, output: 15, read: 0.3, write: 3.75, batch: [1.5, 7.5] }],
    },
    {
      id: "claude-haiku-4-5", name: "Claude Haiku 4.5", size: "small", currentOnly: true, cache: claudeCache(4096),
      rates: [{ input: 1, output: 5, read: 0.1, write: 1.25, batch: [0.5, 2.5] }],
    },
  ],
);

const google = provider(
  {
    provider: "google",
    sourceUrl: "https://aistudio.google.com/docs/pricing",
    maxInputTokens: 1_000_000,
    // Google gives no lifetime until 12 Jan 2027, when it becomes 5 minutes
    // and storing starts to cost 1.25x input. Add `write` to each model then.
    cache: { minTokens: 4096, ttlMinutes: 5, automatic: true },
  },
  [
    {
      id: "gemini-4-carbon", name: "Gemini Carbon", size: "flagship",
      rates: [{ input: 4, output: 20, read: 0.2, batch: [2, 10] }],
    },
    {
      id: "gemini-4-neon", name: "Gemini Neon", size: "flagship",
      rates: [{ input: 3, output: 15, read: 0.15, batch: [1.5, 7.5] }],
    },
    {
      id: "gemini-helium", name: "Gemini Helium", size: "mid",
      rates: [{ input: 1.5, output: 7.5, read: 0.075, batch: [0.75, 3.75] }],
    },
    {
      id: "gemini-4-hydrogen", name: "Gemini Hydrogen", size: "mid",
      rates: [{ input: 1.5, output: 7.5, read: 0.075, batch: [0.75, 3.75] }],
    },
    {
      id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", size: "small", currentOnly: true,
      rates: [{ input: 0.3, output: 2.5, read: 0.03, batch: [0.15, 1.25] }],
    },
  ],
);

const mistral = provider(
  {
    provider: "mistral",
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    maxInputTokens: 1_000_000,
    // Needs a `prompt_cache_key`. No lifetime is published, so 5 minutes is our assumption.
    cache: { minTokens: 64, ttlMinutes: 5, automatic: false },
  },
  [
    {
      id: "mistral-large-4", name: "Mistral Large 4", size: "flagship",
      rates: [{ input: 0.7, output: 2.1, read: 0.07, batch: [0.35, 1.05] }],
    },
    {
      id: "mistral-5-flash", name: "Mistral 5 Flash", size: "mid",
      rates: [{ input: 0.21, output: 0.6, read: 0.025, batch: [0.105, 0.3] }],
    },
    {
      id: "mistral-5-nano", name: "Mistral 5 Nano", size: "small",
      rates: [{ input: 0.105, output: 0.3, read: 0.0125, batch: [0.0525, 0.15] }],
    },
    {
      id: "mistral-small-4", name: "Mistral Small 4", size: "small", currentOnly: true, cache: null,
      rates: [{ input: 0.15, output: 0.6, batch: [0.075, 0.3] }],
    },
  ],
);

const deepseek = provider(
  {
    provider: "deepseek",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    maxInputTokens: 1_000_000,
    // "A few hours to a few days", so an hour is cautious. No minimum is published.
    cache: { minTokens: 1024, ttlMinutes: 60, automatic: true },
  },
  [
    {
      id: "deepseek-flash", name: "DeepSeek V4.1 Flash", size: "mid",
      rates: [{ input: 0.3, output: 1.2, read: 0.006 }],
      offPeak: [{ input: 0.15, output: 0.6, read: 0.003 }],
    },
    {
      id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", size: "flagship", currentOnly: true,
      rates: [{ input: 1.32, output: 3.96, read: 0.044 }],
      offPeak: [{ input: 0.66, output: 1.98, read: 0.022 }],
    },
  ],
);

const together = provider(
  {
    provider: "together",
    sourceUrl: "https://www.together.ai/pricing",
    maxInputTokens: 1_000_000,
    // Batch runs at the normal price for these. The minimum varies, so 1,024 is our assumption.
    cache: { minTokens: 1024, ttlMinutes: 60, automatic: true },
  },
  [
    {
      id: "together/kimi-k3.1-pro", name: "Kimi K3.1 Pro (Together)", size: "flagship",
      rates: [{ input: 2, output: 10, read: 0.2 }],
    },
    {
      id: "together/deepseek-v4.1-flash-1214", name: "DeepSeek V4.1 Flash (Together)", size: "mid",
      rates: [{ input: 0.24, output: 0.96, read: 0.0048 }],
    },
    {
      id: "together/glm-5.3-flash", name: "GLM-5.3 Flash (Together)", size: "small",
      rates: [{ input: 0.15, output: 0.5, read: 0.03 }],
    },
    {
      id: "together/glm-5.3", name: "GLM-5.3 (Together)", size: "flagship", currentOnly: true,
      rates: [{ input: 1.26, output: 3.96, read: 0.234 }],
    },
  ],
);

export const MODELS: CatalogModel[] = [...openai, ...anthropic, ...google, ...mistral, ...deepseek, ...together];
