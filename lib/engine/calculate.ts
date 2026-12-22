import type { Quality, Workload, WorkloadLine } from "@/lib/contracts";
import { EASY_SHARE } from "@/lib/pricing/tiers";
import type { Catalog, CatalogModel, Tier } from "@/lib/pricing/types";
import { modelCost, type Techniques } from "./cost";
import { LEVERS, type CostReport, type Lever, type LineResult, type ModelOption, type Verdict } from "./types";

const LOWEST_TIER: Record<Quality, Tier> = { frontier: 1, good_enough: 2, cheapest: 3 };
const EASY_TIER: Tier = 3;

const EFFICIENT_BELOW_USD = 50;
const CONSULTATION_ABOVE_USD = 1000;
export const METERLINE_DISCOUNT = 0.2;

/** Stored with every saved report. Raise it when the same input would give a different result or shape. */
export const ENGINE_VERSION = "1";

export class UnknownModelError extends Error {
  constructor(readonly modelId: string) {
    super(`Model not in the catalog: ${modelId}`);
    this.name = "UnknownModelError";
  }
}

const OPTIONS_SHOWN = 3;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function suitableModels({ models, placements }: Catalog, line: WorkloadLine, lowestTier: Tier): CatalogModel[] {
  const ids = new Set(
    placements.filter((p) => p.task === line.taskType && p.tier <= lowestTier).map((p) => p.modelId),
  );
  return models.filter(
    (model) =>
      ids.has(model.id) && model.recommendable && !model.retiresOn && line.avgInputTokens <= model.maxInputTokens,
  );
}

/** The tier a model has for a task, or null if it has none. */
export function tierFor({ placements }: Catalog, modelId: string, task: WorkloadLine["taskType"]): Tier | null {
  return placements.find((p) => p.modelId === modelId && p.task === task)?.tier ?? null;
}

function calculateLine(line: WorkloadLine, catalog: Catalog): LineResult {
  const current = catalog.models.find((model) => model.id === line.modelId);
  if (!current) throw new UnknownModelError(line.modelId);

  // Savings the visitor already has belong in today's bill, not in ours.
  const today: Techniques = { batch: line.alreadyBatching, cache: line.alreadyCaching || !!current.cache?.automatic };
  const withBatch: Techniques = { ...today, batch: true };
  const withBoth: Techniques = { batch: true, cache: true };

  const costToday = modelCost(current, line, line.requestsPerMonth, today);
  const mainModels = [current, ...suitableModels(catalog, line, LOWEST_TIER[line.quality])].filter(
    (model) => modelCost(model, line, line.requestsPerMonth, today) <= costToday,
  );
  const easyModels = line.quality === "good_enough" ? suitableModels(catalog, line, EASY_TIER) : [];
  const easyShare = EASY_SHARE[line.taskType];

  type Candidate = { main: CatalogModel; easy: CatalogModel | null; costs: number[] };
  // The cheapest way to use each main model, in the order the models were tried.
  const bestPerMain = new Map<CatalogModel, Candidate>();
  for (const main of mainModels) {
    const afterDowngrade = modelCost(main, line, line.requestsPerMonth, today);
    for (const easy of [null, ...easyModels]) {
      if (easy === main) continue;
      const cost = (use: Techniques) =>
        easy
          ? modelCost(main, line, line.requestsPerMonth * (1 - easyShare), use) +
            modelCost(easy, line, line.requestsPerMonth * easyShare, use)
          : modelCost(main, line, line.requestsPerMonth, use);

      const costs = [afterDowngrade, cost(today), cost(withBatch), cost(withBoth)];
      if (costs[1] > afterDowngrade) continue;
      const known = bestPerMain.get(main);
      if (!known || costs[3] < known.costs[3]) bestPerMain.set(main, { main, easy, costs });
    }
  }
  // A stable sort, and the current model is tried first, so a tie means no change.
  const ranked = [...bestPerMain.values()].sort((a, b) => a.costs[3] - b.costs[3]);
  const { main, easy, costs } = ranked[0];
  const options: ModelOption[] = ranked.slice(0, OPTIONS_SHOWN).map((option) => ({
    modelId: option.main.id,
    easyModelId: option.easy?.id ?? null,
    monthlyCostAfter: option.costs[3],
    tier: tierFor(catalog, option.main.id, line.taskType),
  }));

  return {
    line,
    monthlyCostToday: costToday,
    monthlyCostAfter: costs[3],
    saving: costToday - costs[3],
    steps: LEVERS.map((lever, i) => ({
      lever,
      monthlyCostAfter: costs[i],
      saving: (i === 0 ? costToday : costs[i - 1]) - costs[i],
    })),
    recommendation: { modelId: main.id, easyModelId: easy?.id ?? null, easyShare: easy ? easyShare : 0 },
    options,
  };
}

function verdictFor(saving: number): Verdict {
  if (saving < EFFICIENT_BELOW_USD) return "already_efficient";
  return saving > CONSULTATION_ABOVE_USD ? "consultation" : "savings";
}

/** What each lever saves across all lines, in the order they are applied. */
export function leverTotals(report: CostReport): { lever: Lever; saving: number; monthlyCostAfter: number }[] {
  return LEVERS.map((lever, index) => ({
    lever,
    saving: sum(report.lines.map((line) => line.steps[index].saving)),
    monthlyCostAfter: sum(report.lines.map((line) => line.steps[index].monthlyCostAfter)),
  }));
}

/** Pure: the same workload and catalog always give the same report. Throws `UnknownModelError`. */
export function calculateReport(workload: Workload, catalog: Catalog): CostReport {
  const lines = workload.lines.map((line) => calculateLine(line, catalog));
  const monthlyCostToday = sum(lines.map((line) => line.monthlyCostToday));
  const monthlyCostAfter = sum(lines.map((line) => line.monthlyCostAfter));
  const saving = monthlyCostToday - monthlyCostAfter;

  return {
    lines,
    monthlyCostToday,
    monthlyCostAfter,
    saving,
    annualSaving: saving * 12,
    verdict: verdictFor(saving),
    meterline: {
      monthlyCostAfter: monthlyCostAfter * (1 - METERLINE_DISCOUNT),
      saving: monthlyCostAfter * METERLINE_DISCOUNT,
    },
  };
}
