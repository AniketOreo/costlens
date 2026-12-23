import type { TaskType, WorkloadLine } from "@/lib/contracts";
import { bandFor } from "@/lib/engine/cost";
import type { ComparedModel, LineResult } from "@/lib/engine/types";
import type { Catalog, CatalogModel, Tier } from "@/lib/pricing/types";
import { formatCount, formatDate, formatPrice } from "@/lib/format";
import { QUALITY_LABELS } from "@/lib/workload/labels";

/** Described in MODEL_TIERS.md. */
export const TIER_NAMES: Record<Tier, string> = {
  1: "frontier",
  2: "strong",
  3: "capable for simple work",
};

/** For use inside a sentence. */
const TASK_PHRASES: Record<TaskType, string> = {
  chat: "chat",
  classification_extraction: "classification and extraction",
  summarisation: "summarisation",
  code_generation: "code generation",
  rag_qa: "questions over documents",
  agentic: "agent work",
};

/** Below this, a lever counts as unused. Amounts are US dollars a month. */
const NOTICEABLE = 0.005;

const percent = (share: number) => `${Math.round(share * 100)}%`;

export const modelById = (catalog: Catalog, id: string): CatalogModel => {
  const model = catalog.models.find((candidate) => candidate.id === id);
  if (!model) throw new Error(`Model not in the catalog: ${id}`);
  return model;
};

/** The changes a line needs, in the order the engine applies them. */
export function changesFor(result: LineResult, catalog: Catalog): string[] {
  const { line, recommendation, steps } = result;
  const used = steps.map((step) => step.saving > NOTICEABLE);
  const changes: string[] = [];
  if (used[0]) changes.push(`Switch to ${modelById(catalog, recommendation.modelId).name}`);
  if (used[1] && recommendation.easyModelId) {
    changes.push(
      `Send the easiest ${percent(recommendation.easyShare)} of requests to ${modelById(catalog, recommendation.easyModelId).name}`,
    );
  }
  if (used[2]) changes.push(`Batch the ${percent(line.delayTolerantShare)} of requests that can wait`);
  if (used[3]) changes.push("Cache the part of the prompt that repeats");
  return changes;
}

/** One sentence on why the recommendation fits, built only from the catalog and the engine's result. */
export function lineReason(result: LineResult, catalog: Catalog): string {
  const { line, recommendation, steps } = result;
  const current = modelById(catalog, line.modelId);
  const main = modelById(catalog, recommendation.modelId);
  const easy = recommendation.easyModelId ? modelById(catalog, recommendation.easyModelId) : null;
  const task = TASK_PHRASES[line.taskType];
  const quality = `“${QUALITY_LABELS[line.quality].name}”`;
  const tierOf = (model: CatalogModel) =>
    catalog.placements.find((p) => p.modelId === model.id && p.task === line.taskType)?.tier;
  const prices = (model: CatalogModel, units = "") => {
    const band = bandFor(model, line);
    return `${formatPrice(band.input)}${units && " in"} and ${formatPrice(band.output)}${units && ` out ${units}`}`;
  };
  const split = easy ? `, and the easiest ${percent(recommendation.easyShare)} of requests go to ${easy.name}` : "";

  if (main !== current) {
    const fits = `${main.name} is rated ${TIER_NAMES[tierOf(main)!]} for ${task}, which meets ${quality}`;
    const cheaperList = bandFor(main, line).input <= bandFor(current, line).input;
    return cheaperList
      ? `${fits}, and costs ${prices(main, "per million tokens")}, against ${prices(current)} for ${current.name}${split}.`
      : `${fits}, and once its discounts are counted it gives the lowest bill${split}.`;
  }
  if (easy) {
    return `You keep ${current.name}${split}, which is rated ${TIER_NAMES[tierOf(easy)!]} for ${task}.`;
  }
  const batch = steps[2].saving > NOTICEABLE;
  const cache = steps[3].saving > NOTICEABLE;
  if (batch || cache) {
    const how = [batch && "batch the requests that can wait", cache && "cache the repeated prompt"].filter(Boolean);
    return `Nothing cheaper meets ${quality} for ${task}, so you keep ${current.name} and ${how.join(" and ")}.`;
  }
  return `${current.name} is already the cheapest option we found that meets ${quality} for ${task}.`;
}

/** The model in use always stays in view, to compare against. */
export const meetsQualityBar = ({ fit }: ComparedModel) => fit === "current" || fit === "suitable" || fit === "dearer";

/** Why a model in the full comparison is or isn't one to use. `pick` marks the recommended model. */
export function fitText({ fit, tier }: ComparedModel, model: CatalogModel, pick: boolean): string {
  switch (fit) {
    case "current":
      return pick ? "You use this now, and it’s our pick" : "You use this now";
    case "suitable":
      return pick ? "Our pick" : `Rated ${TIER_NAMES[tier!]}`;
    case "dearer":
      return `Rated ${TIER_NAMES[tier!]}, but a plain switch costs more`;
    case "below_quality":
      return "Below your quality bar";
    case "older":
      return "Older, or without a current public score";
    case "retiring":
      return `Shuts down on ${formatDate(model.retiresOn!)}`;
    case "prompt_too_long":
      return "Can’t take a prompt this long";
  }
}

/** What the visitor entered, for people who only have the report. */
export function usageSentence(line: WorkloadLine): string {
  const sizes = `${formatCount(line.avgInputTokens)} tokens in and ${formatCount(line.avgOutputTokens)} out`;
  const shares = [
    line.repeatedPrefixShare > 0 && `${percent(line.repeatedPrefixShare)} of the input repeats`,
    line.delayTolerantShare > 0 && `${percent(line.delayTolerantShare)} of requests can wait`,
  ].filter((part) => typeof part === "string");
  const extra = shares.length > 0 ? ` ${shares.join(", and ")}.` : "";
  const each = line.requestsPerMonth === 1 ? "1 request a month" : `${formatCount(line.requestsPerMonth)} requests a month`;
  return `${each}, averaging ${sizes}.${extra} Quality needed: ${QUALITY_LABELS[line.quality].name.toLowerCase()}.`;
}
