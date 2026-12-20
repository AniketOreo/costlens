import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import { pricingSourcesMarkdown, tierTableRows } from "@/lib/pricing/sources";
import { SCORES } from "@/lib/pricing/tiers";
import { comparePrices } from "../../scripts/compare-prices";

const { models, placements } = CATALOG;

const OFFICIAL_HOSTS = [
  "developers.openai.com",
  "platform.claude.com",
  "aistudio.google.com",
  "docs.mistral.ai",
  "api-docs.deepseek.com",
  "www.together.ai",
];

describe("price catalog", () => {
  it("has an official source and a check date for every model", () => {
    for (const model of models) {
      expect(OFFICIAL_HOSTS).toContain(new URL(model.sourceUrl).host);
      expect(model.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("has unique IDs and covers every provider", () => {
    expect(new Set(models.map((model) => model.id)).size).toBe(models.length);
    expect(new Set(models.map((model) => model.provider)).size).toBe(6);
  });

  it("has plausible prices and price bands in order", () => {
    for (const model of models) {
      expect(model.bands.at(-1)!.maxPromptTokens).toBeNull();
      expect(model.bands.slice(0, -1).every((band) => band.maxPromptTokens! > 0)).toBe(true);
      for (const band of [...model.bands, ...(model.offPeakBands ?? [])]) {
        expect(band.input).toBeGreaterThan(0);
        expect(band.output).toBeGreaterThan(band.input);
        if (band.cacheRead !== null) expect(band.cacheRead).toBeLessThan(band.input);
        if (band.batchInput !== null) expect(band.batchInput).toBeLessThan(band.input);
        if (band.batchOutput !== null) expect(band.batchOutput).toBeLessThan(band.output);
      }
    }
  });

  it("has a public quality score for every model we may recommend", () => {
    const recommendable = models.filter((model) => model.recommendable).map((model) => model.id);
    expect(Object.keys(SCORES).sort()).toEqual(recommendable.sort());
    expect(placements.length).toBeGreaterThan(0);
  });
});

describe("documents", () => {
  it("keeps PRICING_SOURCES.md in step with the catalog", async () => {
    await expect(pricingSourcesMarkdown(models)).toMatchFileSnapshot("../../PRICING_SOURCES.md");
  });

  it("keeps the table in MODEL_TIERS.md in step with the tiers", () => {
    const rows = readFileSync("MODEL_TIERS.md", "utf8").split(/\r?\n/);
    for (const row of tierTableRows(models)) expect(rows).toContain(row);
  });
});

describe("price check", () => {
  const opus = models.find((model) => model.id === "claude-opus-5-5")!;

  it("accepts matching prices and ignores ones the reference doesn't list", () => {
    expect(comparePrices(opus, { input: 4, output: 20 })).toEqual([]);
  });

  it("reports a different price and an unknown retirement date", () => {
    expect(comparePrices(opus, { input: 5, retiresOn: "2027-09-22" })).toEqual([
      "input: ours 4, theirs 5",
      "retirement: ours none, theirs 2027-09-22",
    ]);
  });
});
