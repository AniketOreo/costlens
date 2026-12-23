import { describe, expect, it } from "vitest";
import { Quality, TaskType, type WorkloadLine } from "@/lib/contracts";
import { calculateReport, compareModels, UnknownModelError } from "@/lib/engine/calculate";
import { CATALOG } from "@/lib/pricing/catalog";
import { fitText, meetsQualityBar, modelById } from "@/lib/results/explain";
import { EXAMPLE_LINE } from "@/lib/workload/example";

const row = (line: WorkloadLine, modelId: string) =>
  compareModels(line, CATALOG).find((compared) => compared.modelId === modelId)!;

describe("comparing every model", () => {
  it("lists each model once, cheapest first", () => {
    const rows = compareModels(EXAMPLE_LINE, CATALOG);
    expect(rows.map((compared) => compared.modelId).sort()).toEqual(CATALOG.models.map((model) => model.id).sort());
    const bills = rows.flatMap(({ costs }) => (costs ? [costs.afterChanges] : []));
    expect(bills).toEqual(bills.toSorted((a, b) => a - b));
  });

  it("agrees with the recommendation for every model, task and quality", () => {
    for (const { id: modelId } of CATALOG.models) {
      for (const taskType of TaskType.options) {
        for (const quality of Quality.options) {
          const line = { ...EXAMPLE_LINE, modelId, taskType, quality };
          const [result] = calculateReport({ lines: [line] }, CATALOG).lines;
          const usable = compareModels(line, CATALOG).filter(({ fit }) => fit === "current" || fit === "suitable");
          expect(usable[0].costs!.afterChanges).toBe(result.monthlyCostAfter);
          expect(row(line, modelId).costs!.switchOnly).toBe(result.monthlyCostToday);
        }
      }
    }
  });

  it("says why a model isn't suggested", () => {
    const fits = new Map(compareModels(EXAMPLE_LINE, CATALOG).map((compared) => [compared.modelId, compared.fit]));
    expect(fits.get("claude-opus-5-5")).toBe("current");
    expect(fits.get("gpt-6.1-terra")).toBe("suitable");
    expect(fits.get("claude-fable-5-2")).toBe("dearer");
    expect(fits.get("gpt-6-luna")).toBe("below_quality");
    for (const model of CATALOG.models.filter((candidate) => candidate.retiresOn)) {
      expect(fits.get(model.id)).toBe("retiring");
    }
  });

  it("gives no price where the prompt doesn't fit", () => {
    const avgInputTokens = Math.min(...CATALOG.models.map((model) => model.maxInputTokens)) + 1;
    const line = { ...EXAMPLE_LINE, avgInputTokens };
    const tooLong = compareModels(line, CATALOG).filter(({ fit }) => fit === "prompt_too_long");
    expect(tooLong.length).toBeGreaterThan(0);
    for (const { modelId, costs } of tooLong) {
      expect(modelById(CATALOG, modelId).maxInputTokens).toBeLessThan(avgInputTokens);
      expect(costs).toBeNull();
    }
  });

  it("explains every row in words", () => {
    for (const compared of compareModels(EXAMPLE_LINE, CATALOG)) {
      const text = fitText(compared, modelById(CATALOG, compared.modelId), false);
      expect(text).not.toMatch(/undefined|null|Invalid/);
      expect(meetsQualityBar(compared)).toBe(/^Rated|^You use/.test(text));
    }
  });

  it("refuses a model it doesn't know", () => {
    expect(() => compareModels({ ...EXAMPLE_LINE, modelId: "nope" }, CATALOG)).toThrow(UnknownModelError);
  });
});
