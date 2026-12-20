import { TaskType } from "@/lib/contracts";
import { PLACEMENTS } from "./tiers";
import type { CatalogModel, PriceBand, Provider } from "./types";

export const PROVIDER_NAMES: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI (open-weight models)",
};

const NOTES: Partial<Record<Provider, string>> = {
  anthropic: "Caching prices are for the 5-minute cache.",
  openai: "Caching prices are for the 30-minute cache. Models before GPT-5.6 have no charge for storing.",
  google:
    "From 12 January 2027, storing in the cache costs 1.25x the input price on Gemini 4 models: https://aistudio.google.com/docs/caching",
  mistral: "Batch is 50% off: https://docs.mistral.ai/studio-api/batch-processing",
  deepseek: "Peak is 01:00 to 04:00 and 06:00 to 10:00 UTC, Monday to Friday, except Chinese public holidays.",
  together: "Batch has no discount for these models: https://docs.together.ai/docs/inference/batch/overview",
};

const tokens = (count: number) => count.toLocaleString("en-US");

function bandLines(model: CatalogModel, band: PriceBand, previous: PriceBand | undefined, when: string): string[] {
  const size = band.maxPromptTokens
    ? ` (prompts up to ${tokens(band.maxPromptTokens)} tokens)`
    : previous?.maxPromptTokens
      ? ` (prompts over ${tokens(previous.maxPromptTokens)} tokens)`
      : "";
  const label = `${model.name}${size}${when}`;
  const source = `-- ${model.sourceUrl} -- checked ${model.checkedOn}`;
  const lines = [`- ${label}: input $${band.input} / output $${band.output} per 1M tokens ${source}`];
  if (band.cacheRead !== null) {
    lines.push(
      `- ${label} prompt caching: write $${band.cacheWrite} / read $${band.cacheRead} per 1M tokens ${source}`,
    );
  }
  if (band.batchInput !== null) {
    lines.push(`- ${label} batch: input $${band.batchInput} / output $${band.batchOutput} per 1M tokens ${source}`);
  }
  return lines;
}

/** The whole of PRICING_SOURCES.md, so the document can't drift from the catalog. */
export function pricingSourcesMarkdown(models: CatalogModel[]): string {
  const sections = (Object.keys(PROVIDER_NAMES) as Provider[]).map((provider) => {
    const lines = models
      .filter((model) => model.provider === provider)
      .flatMap((model) => [
        ...model.bands.flatMap((band, i) =>
          bandLines(model, band, model.bands[i - 1], model.offPeakBands ? ", peak hours" : ""),
        ),
        ...(model.offPeakBands ?? []).flatMap((band) => bandLines(model, band, undefined, ", off-peak hours")),
        ...(model.retiresOn ? [`- ${model.name} shuts down on ${model.retiresOn}, so it is never recommended`] : []),
      ]);
    const note = NOTES[provider] ? `${NOTES[provider]}\n\n` : "";
    return `## ${PROVIDER_NAMES[provider]}\n${note}${lines.join("\n")}\n`;
  });
  return [
    "# Pricing sources",
    "",
    "Every price in the engine, with its official page and the date it was checked. USD per 1M tokens.",
    "",
    "Generated from [lib/pricing/models.ts](lib/pricing/models.ts) by `npm test -- -u`. A test fails if the two differ.",
    "",
    "- A missing caching or batch line means we found no such price published, so we count no saving.",
    "- A cache write at the input price means the provider charges nothing extra to store.",
    "",
    ...sections,
  ].join("\n");
}

/** Rows for the table in MODEL_TIERS.md. */
export function tierTableRows(models: CatalogModel[]): string[] {
  return models
    .filter((model) => model.recommendable)
    .map((model) => {
      const tiers = TaskType.options.map(
        (task) => PLACEMENTS.find((p) => p.modelId === model.id && p.task === task)?.tier ?? "–",
      );
      return `| ${model.name} | ${tiers.join(" | ")} |`;
    });
}
