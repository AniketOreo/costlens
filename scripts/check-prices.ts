/**
 * Compares our catalog with two community price lists and reports differences.
 * Run with `npm run check:prices`. It changes nothing: the official page decides.
 * Only the price for normal-length prompts is compared.
 */
import { MODELS } from "../lib/pricing/models.ts";
import type { CatalogModel } from "../lib/pricing/types.ts";
import { comparePrices, type ReferencePrice } from "./compare-prices.ts";

const LITELLM = "https://raw.githubusercontent.com/BerriAI/litellm/HEAD/model_prices_and_context_window.json";
const OPENROUTER = "https://openrouter.ai/api/v1/models";

/** Where LiteLLM's name isn't just a prefix and our ID. */
const LITELLM_IDS: Record<string, string> = {
  "mistral-small-4": "mistral/mistral-small-latest",
  "together/kimi-k3.1-pro": "together_ai/moonshotai/Kimi-K3.1-Pro",
  "together/deepseek-v4.1-flash-1214": "together_ai/deepseek-ai/DeepSeek-V4.1-Flash-1214",
  "together/glm-5.3-flash": "together_ai/zai-org/GLM-5.3-Flash",
  "together/glm-5.3": "together_ai/zai-org/GLM-5.3",
};
const LITELLM_PREFIXES = { google: "gemini/", mistral: "mistral/", deepseek: "deepseek/" } as Record<string, string>;

/** Differences already checked on the official page, with the reason we differ. */
const ACCEPTED: Record<string, string> = {
  "mistral-small-4 cacheRead":
    "Mistral's price table shows no cached price, though its caching guide implies 10% of input. We count no saving.",
};

type LiteLlm = Record<string, Record<string, unknown>>;
type OpenRouter = { data: { id: string; pricing: Record<string, string> }[] };

const perMillion = (price: unknown) =>
  price === undefined || price === null ? undefined : Number((Number(price) * 1e6).toPrecision(8));

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json() as Promise<T>;
}

function fromLiteLlm(list: LiteLlm, model: CatalogModel): ReferencePrice | undefined {
  const entry = list[LITELLM_IDS[model.id] ?? (LITELLM_PREFIXES[model.provider] ?? "") + model.id];
  if (entry?.input_cost_per_token === undefined) return undefined;
  return {
    input: perMillion(entry.input_cost_per_token),
    output: perMillion(entry.output_cost_per_token),
    cacheRead: perMillion(entry.cache_read_input_token_cost),
    // Zero or missing means no extra charge, which we store as the input price.
    cacheWrite: perMillion(entry.cache_creation_input_token_cost || undefined),
    batchInput: perMillion(entry.input_cost_per_token_batches),
    batchOutput: perMillion(entry.output_cost_per_token_batches),
    retiresOn: entry.deprecation_date as string | undefined,
  };
}

function fromOpenRouter(list: OpenRouter, model: CatalogModel): ReferencePrice | undefined {
  // Open-weight models have several hosts there, so only first-party prices can match.
  if (!["openai", "anthropic", "google"].includes(model.provider)) return undefined;
  const name = model.provider === "anthropic" ? model.id.replace(/-(\d+)-(\d+)$/, "-$1.$2") : model.id;
  const entry = list.data.find(({ id }) => id === `${model.provider}/${name}`);
  return (
    entry && {
      input: perMillion(entry.pricing.prompt),
      output: perMillion(entry.pricing.completion),
      cacheRead: perMillion(entry.pricing.input_cache_read),
    }
  );
}

const [litellm, openrouter] = await Promise.all([getJson<LiteLlm>(LITELLM), getJson<OpenRouter>(OPENROUTER)]);

let differences = 0;
let unlisted = 0;
for (const model of MODELS) {
  const references = { LiteLLM: fromLiteLlm(litellm, model), OpenRouter: fromOpenRouter(openrouter, model) };
  if (!references.LiteLLM && !references.OpenRouter) {
    unlisted++;
    console.log(`?  ${model.id}: in neither list`);
  }
  for (const [name, reference] of Object.entries(references)) {
    for (const difference of reference ? comparePrices(model, reference) : []) {
      if (ACCEPTED[`${model.id} ${difference.split(":")[0]}`]) continue;
      differences++;
      console.log(`!  ${model.id} (${name}) ${difference}. Check ${model.sourceUrl}`);
    }
  }
}

console.log(`${MODELS.length} models checked: ${differences} differences, ${unlisted} in neither list.`);
process.exitCode = differences > 0 ? 1 : 0;
