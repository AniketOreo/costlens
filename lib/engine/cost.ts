import type { WorkloadLine } from "@/lib/contracts";
import type { CatalogModel, PriceBand } from "@/lib/pricing/types";

const MINUTES_PER_MONTH = 30 * 24 * 60;

export type Techniques = { batch: boolean; cache: boolean };

/** Price band for the line's average prompt. Off-peak applies only to the model in use today. */
export function bandFor(model: CatalogModel, line: WorkloadLine): PriceBand {
  const bands = (model.id === line.modelId && model.offPeakBands) || model.bands;
  return (
    bands.find((band) => band.maxPromptTokens === null || line.avgInputTokens <= band.maxPromptTokens) ??
    bands[bands.length - 1]
  );
}

/**
 * Chance that the cached prefix is still there when the next request arrives.
 * Assumes random arrivals, one shared prefix, and that each use renews it.
 */
export function cacheHitRate(requestsPerMonth: number, ttlMinutes: number): number {
  return 1 - Math.exp((-requestsPerMonth * ttlMinutes) / MINUTES_PER_MONTH);
}

/**
 * Monthly cost of sending `requests` of this line to one model. Batching and
 * caching are options: each is used only where it makes the bill smaller.
 */
export function modelCost(model: CatalogModel, line: WorkloadLine, requests: number, use: Techniques): number {
  const band = bandFor(model, line);
  const perRequest = (inputPrice: number, outputPrice: number) =>
    (line.avgInputTokens * inputPrice + line.avgOutputTokens * outputPrice) / 1e6;

  const live = (count: number) => {
    const plain = count * perRequest(band.input, band.output);
    const prefix = line.avgInputTokens * line.repeatedPrefixShare;
    if (!use.cache || !model.cache || band.cacheRead === null || band.cacheWrite === null) return plain;
    if (prefix < model.cache.minTokens) return plain;

    const hitRate = cacheHitRate(count, model.cache.ttlMinutes);
    const prefixPrice = hitRate * band.cacheRead + (1 - hitRate) * band.cacheWrite;
    return Math.min(plain, plain + (count * prefix * (prefixPrice - band.input)) / 1e6);
  };

  const allLive = live(requests);
  if (!use.batch || band.batchInput === null || band.batchOutput === null) return allLive;

  // Batched requests get no cache discount, because hits aren't guaranteed there.
  const batched = requests * line.delayTolerantShare;
  return Math.min(allLive, live(requests - batched) + batched * perRequest(band.batchInput, band.batchOutput));
}
