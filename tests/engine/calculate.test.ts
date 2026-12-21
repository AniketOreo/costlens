import { describe, expect, it } from "vitest";
import type { WorkloadLine } from "@/lib/contracts";
import { calculateReport, leverTotals, UnknownModelError } from "@/lib/engine/calculate";
import { cacheHitRate } from "@/lib/engine/cost";
import type { Lever } from "@/lib/engine/types";
import { CATALOG } from "@/lib/pricing/catalog";
import type { Catalog } from "@/lib/pricing/types";

/** The worked example in ARCHITECTURE.md. */
const example: WorkloadLine = {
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

const only = (...ids: string[]): Catalog => ({
  ...CATALOG,
  models: CATALOG.models.filter((model) => ids.includes(model.id)),
});
const CLAUDE = only("claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5");

const run = (changes: Partial<WorkloadLine> = {}, catalog: Catalog = CATALOG) =>
  calculateReport({ lines: [{ ...example, ...changes }] }, catalog);
const savingOf = (report: ReturnType<typeof run>, lever: Lever) =>
  report.lines[0].steps.find((step) => step.lever === lever)!.saving;
const tierOf = (modelId: string, task: string) =>
  CATALOG.placements.find((p) => p.modelId === modelId && p.task === task)?.tier;

describe("cost engine", () => {
  it("works out today's bill from list prices", () => {
    // 200,000 x (3,000 x $4 + 400 x $20) / 1M
    expect(run().monthlyCostToday).toBeCloseTo(4000, 6);
  });

  it("matches the hand-checked example at every step", () => {
    const report = run({}, CLAUDE);
    const costs = report.lines[0].steps.map((step) => Number(step.monthlyCostAfter.toFixed(2)));
    expect(costs).toEqual([2000, 1430, 1251.25, 884.91]);
    expect(report.lines[0].recommendation).toEqual({
      modelId: "claude-sonnet-5-5",
      easyModelId: "claude-haiku-5-5",
      easyShare: 0.3,
    });
  });

  it("doesn't count savings twice", () => {
    const report = run({}, CLAUDE);
    const parts = report.lines[0].steps.reduce((total, step) => total + step.saving, 0);
    expect(parts).toBeCloseTo(report.saving, 6);
    expect(report.saving).toBeCloseTo(3115.09, 2);

    // Each lever priced against the original bill, then added up, exceeds the whole bill.
    const requests = example.requestsPerMonth;
    const haiku = (requests * (3000 * 0.1 + 400 * 0.5)) / 1e6;
    const downgrade = 4000 / 2;
    const routing = 0.3 * (4000 - haiku);
    const batch = 0.25 * (4000 / 2);
    const caching = (requests * 1800 * (4 - 0.2)) / 1e6;
    const naive = downgrade + routing + batch + caching;
    expect(naive).toBeGreaterThan(report.monthlyCostToday);
    expect(report.saving).toBeLessThan(report.monthlyCostToday);
  });

  it("never makes a bill larger, for any model, task and quality", () => {
    for (const model of CATALOG.models) {
      for (const taskType of ["chat", "code_generation", "agentic"] as const) {
        for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
          const [line] = run({ modelId: model.id, taskType, quality }).lines;
          for (const step of line.steps) expect(step.saving).toBeGreaterThanOrEqual(-1e-9);
        }
      }
    }
  });

  it("keeps to the quality the visitor asked for", () => {
    const frontier = run({ quality: "frontier" }).lines[0].recommendation;
    expect(tierOf(frontier.modelId, "chat")).toBe(1);
    const goodEnough = run({ quality: "good_enough" }).lines[0].recommendation;
    expect(tierOf(goodEnough.modelId, "chat")).toBeLessThanOrEqual(2);
  });

  it("splits requests between models only when good enough is fine", () => {
    expect(savingOf(run({}, CLAUDE), "routing")).toBeGreaterThan(0);
    for (const quality of ["frontier", "cheapest"] as const) {
      expect(run({ quality }).lines[0].recommendation.easyModelId).toBeNull();
    }
  });

  it("never recommends old models or ones that are shutting down", () => {
    const usable = new Set(CATALOG.models.filter((m) => m.recommendable && !m.retiresOn).map((m) => m.id));
    for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
      const { modelId } = run({ modelId: "gpt-4o", quality }).lines[0].recommendation;
      expect(modelId === "gpt-4o" || usable.has(modelId)).toBe(true);
    }
  });

  it("rejects a model that isn't in the catalog", () => {
    expect(() => run({ modelId: "made-up" })).toThrow(UnknownModelError);
  });
});

describe("model options", () => {
  it("lists up to three different models, cheapest first, led by the recommendation", () => {
    for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
      for (const modelId of ["claude-opus-5-5", "gpt-4o", "mistral-5-nano"]) {
        const [line] = run({ modelId, quality }).lines;
        const ids = line.options.map((option) => option.modelId);
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.length).toBeLessThanOrEqual(3);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids[0]).toBe(line.recommendation.modelId);
        expect(line.options[0].easyModelId).toBe(line.recommendation.easyModelId);
        expect(line.options[0].monthlyCostAfter).toBeCloseTo(line.monthlyCostAfter, 9);
        const costs = line.options.map((option) => option.monthlyCostAfter);
        expect(costs).toEqual([...costs].sort((a, b) => a - b));
      }
    }
  });

  it("only offers models that meet the quality asked for", () => {
    const [line] = run({ quality: "frontier" }).lines;
    expect(line.options.map((option) => option.tier)).toEqual(line.options.map(() => 1));
  });

  it("includes the current model when it is among the cheapest", () => {
    const [line] = run({}, CLAUDE).lines;
    expect(line.options.map((option) => option.modelId)).toEqual([
      "claude-sonnet-5-5",
      "claude-opus-5-5",
    ]);
  });
});

describe("caching", () => {
  const sonnet = only("claude-sonnet-5-5");
  const line = { modelId: "claude-sonnet-5-5", delayTolerantShare: 0 } as const;

  it("depends on how often requests arrive", () => {
    expect(cacheHitRate(40_000, 5)).toBeCloseTo(0.99, 2);
    expect(cacheHitRate(1_000, 5)).toBeCloseTo(0.11, 2);
  });

  it("is skipped at low traffic, where write fees make it a loss", () => {
    expect(savingOf(run({ ...line, requestsPerMonth: 1_000 }, sonnet), "caching")).toBe(0);
    expect(savingOf(run({ ...line, requestsPerMonth: 100_000 }, sonnet), "caching")).toBeGreaterThan(0);
  });

  it("is skipped when the repeated part is too short to cache", () => {
    // Claude 5.5 needs 512 tokens: 60% of 800 is 480, and of 1,000 is 600.
    expect(savingOf(run({ ...line, avgInputTokens: 800 }, sonnet), "caching")).toBe(0);
    expect(savingOf(run({ ...line, avgInputTokens: 1000 }, sonnet), "caching")).toBeGreaterThan(0);
  });

  it("isn't offered again if the visitor has it, or the provider does it automatically", () => {
    expect(savingOf(run({ ...line, alreadyCaching: true }, sonnet), "caching")).toBe(0);
    expect(savingOf(run({ modelId: "gpt-6.1-terra", delayTolerantShare: 0 }, only("gpt-6.1-terra")), "caching")).toBe(0);
  });
});

describe("batching", () => {
  const sonnet = only("claude-sonnet-5-5");
  const line = { modelId: "claude-sonnet-5-5", repeatedPrefixShare: 0, delayTolerantShare: 0.5 } as const;

  it("halves the price of the share that can wait", () => {
    const report = run(line, sonnet);
    expect(savingOf(report, "batch")).toBeCloseTo(report.monthlyCostToday * 0.25, 6);
  });

  it("saves nothing when the provider has no batch price, or it is already used", () => {
    expect(savingOf(run({ ...line, modelId: "deepseek-flash" }, only("deepseek-flash")), "batch")).toBe(0);
    expect(savingOf(run({ ...line, alreadyBatching: true }, sonnet), "batch")).toBe(0);
  });
});

describe("prices that vary", () => {
  it("charges the long-prompt price above the limit", () => {
    const line = { repeatedPrefixShare: 0, avgOutputTokens: 1, requestsPerMonth: 1000 } as const;
    const cost = (modelId: string, avgInputTokens: number) =>
      run({ ...line, modelId, avgInputTokens }, only(modelId)).monthlyCostToday;
    expect(cost("claude-haiku-5-5", 100_000)).toBeCloseTo(10, 2);
    expect(cost("claude-haiku-5-5", 100_001)).toBeCloseTo(50, 2);
    expect(cost("gpt-6.1-terra", 272_000)).toBeCloseTo(272, 1);
    expect(cost("gpt-6.1-terra", 272_001)).toBeCloseTo(544, 1);
  });

  it("uses off-peak prices for today's bill and peak prices for a recommendation", () => {
    const line = { quality: "cheapest", repeatedPrefixShare: 0, delayTolerantShare: 0 } as const;
    const current = run({ ...line, modelId: "deepseek-flash" }, only("deepseek-flash"));
    expect(current.monthlyCostToday).toBeCloseTo((200_000 * (3000 * 0.15 + 400 * 0.6)) / 1e6, 6);

    const recommended = run(line, only("claude-opus-5-5", "deepseek-flash"));
    expect(recommended.monthlyCostAfter).toBeCloseTo((200_000 * (3000 * 0.3 + 400 * 1.2)) / 1e6, 6);
  });
});

describe("report totals", () => {
  it("adds up several lines", () => {
    const report = calculateReport({ lines: [example, { ...example, modelId: "gpt-5.5" }] }, CATALOG);
    const total = (key: "monthlyCostToday" | "saving") => report.lines[0][key] + report.lines[1][key];
    expect(report.monthlyCostToday).toBeCloseTo(total("monthlyCostToday"), 6);
    expect(report.saving).toBeCloseTo(total("saving"), 6);
    expect(report.annualSaving).toBeCloseTo(report.saving * 12, 6);
  });

  it("splits the saving by lever, and the parts add up to the whole", () => {
    const report = calculateReport({ lines: [example, { ...example, modelId: "gpt-5.5" }] }, CATALOG);
    const totals = leverTotals(report);
    expect(totals.map((total) => total.lever)).toEqual(["downgrade", "routing", "batch", "caching"]);
    expect(totals.reduce((sum, total) => sum + total.saving, 0)).toBeCloseTo(report.saving, 6);
    expect(totals[3].monthlyCostAfter).toBeCloseTo(report.monthlyCostAfter, 6);
  });

  it("keeps Meterline's discount out of the saving and the verdict", () => {
    // $1,000 a month on the only model available, so there is nothing to improve.
    const line = { modelId: "claude-sonnet-5-5", requestsPerMonth: 100_000, repeatedPrefixShare: 0, delayTolerantShare: 0 };
    const report = run(line, only("claude-sonnet-5-5"));
    expect(report.monthlyCostToday).toBeCloseTo(1000, 6);
    expect(report.saving).toBe(0);
    expect(report.verdict).toBe("already_efficient");
    expect(report.meterline.saving).toBeCloseTo(200, 6);
  });

  it("offers a consultation only above $1,000 a month", () => {
    // Opus to Sonnet saves $0.01 per request at 3,000 in and 400 out.
    const line = { quality: "frontier", repeatedPrefixShare: 0, delayTolerantShare: 0 } as const;
    const verdict = (requestsPerMonth: number) => run({ ...line, requestsPerMonth }, CLAUDE).verdict;
    expect(verdict(4_000)).toBe("already_efficient");
    expect(verdict(50_000)).toBe("savings");
    expect(verdict(150_000)).toBe("consultation");
  });
});
