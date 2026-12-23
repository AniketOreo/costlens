import type { Quality, Workload, WorkloadLine } from "@/lib/contracts";
import { EASY_SHARE } from "@/lib/pricing/tiers";
import type { Catalog, CatalogModel, Tier } from "@/lib/pricing/types";
import { modelCost, type Techniques } from "./cost";
import {
  LEVERS,
  type ComparedModel,
  type CostReport,
  type Fit,
  type Lever,
  type LineResult,
  type ModelOption,
  type Verdict,
} from "./types";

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

/** Savings the visitor already has belong in today's bill, not in ours. */
const techniquesToday = (line: WorkloadLine, current: CatalogModel): Techniques => ({
  batch: line.alreadyBatching,
  cache: line.alreadyCaching || !!current.cache?.automatic,
});

/** One main model, used as cheaply as it can be. `costs` has one bill per lever, in order. */
type Candidate = { main: CatalogModel; easy: CatalogModel | null; costs: number[] };

/** The cheapest way to run a line on one main model, with or without a small model for its easy requests. */
function cheapestUse(main: CatalogModel, line: WorkloadLine, catalog: Catalog, today: Techniques): Candidate {
  const easyModels = line.quality === "good_enough" ? suitableModels(catalog, line, EASY_TIER) : [];
  const easyShare = EASY_SHARE[line.taskType];
  const afterDowngrade = modelCost(main, line, line.requestsPerMonth, today);

  const candidates = [null, ...easyModels.filter((easy) => easy !== main)].map((easy): Candidate => {
    const cost = (use: Techniques) =>
      easy
        ? modelCost(main, line, line.requestsPerMonth * (1 - easyShare), use) +
          modelCost(easy, line, line.requestsPerMonth * easyShare, use)
        : modelCost(main, line, line.requestsPerMonth, use);
    return {
      main,
      easy,
      costs: [afterDowngrade, cost(today), cost({ ...today, batch: true }), cost({ batch: true, cache: true })],
    };
  });
  // The first has no split, so a tie means no change.
  return candidates
    .filter(({ costs }) => costs[1] <= afterDowngrade)
    .reduce((best, next) => (next.costs[3] < best.costs[3] ? next : best));
}

function calculateLine(line: WorkloadLine, catalog: Catalog): LineResult {
  const current = catalog.models.find((model) => model.id === line.modelId);
  if (!current) throw new UnknownModelError(line.modelId);

  const today = techniquesToday(line, current);
  const costToday = modelCost(current, line, line.requestsPerMonth, today);
  // The current model comes first and the sort is stable, so a tie means no change.
  const mainModels = new Set([current, ...suitableModels(catalog, line, LOWEST_TIER[line.quality])]);
  const ranked = [...mainModels]
    .map((main) => cheapestUse(main, line, catalog, today))
    .filter(({ costs }) => costs[0] <= costToday)
    .sort((a, b) => a.costs[3] - b.costs[3]);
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
    recommendation: { modelId: main.id, easyModelId: easy?.id ?? null, easyShare: easy ? EASY_SHARE[line.taskType] : 0 },
    options,
  };
}

/**
 * Every model in the catalog on one line's workload, cheapest first, with the reason we would or wouldn't
 * suggest it. Priced by the same code as the recommendation, so the two can't disagree.
 */
export function compareModels(line: WorkloadLine, catalog: Catalog): ComparedModel[] {
  const current = catalog.models.find((model) => model.id === line.modelId);
  if (!current) throw new UnknownModelError(line.modelId);
  const today = techniquesToday(line, current);
  const costToday = modelCost(current, line, line.requestsPerMonth, today);

  return catalog.models
    .map((model): ComparedModel => {
      const tier = tierFor(catalog, model.id, line.taskType);
      if (model !== current && line.avgInputTokens > model.maxInputTokens) {
        return { modelId: model.id, tier, fit: "prompt_too_long", costs: null };
      }
      const { costs } = cheapestUse(model, line, catalog, today);
      const fit = (): Fit => {
        if (model === current) return "current";
        if (model.retiresOn) return "retiring";
        if (!model.recommendable) return "older";
        if (tier === null || tier > LOWEST_TIER[line.quality]) return "below_quality";
        return costs[0] <= costToday ? "suitable" : "dearer";
      };
      return { modelId: model.id, tier, fit: fit(), costs: { switchOnly: costs[0], afterChanges: costs[3] } };
    })
    .sort((a, b) => (a.costs?.afterChanges ?? Infinity) - (b.costs?.afterChanges ?? Infinity));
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
