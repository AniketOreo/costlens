import { z } from "zod";
import { MAX_WORKLOAD_LINES, Quality, TaskType, WorkloadLine } from "@/lib/contracts";
import { formatCount } from "@/lib/format";
import type { CatalogModel } from "@/lib/pricing/types";

const typed = z.string().max(20);

/**
 * A line as typed, so half-finished entries survive a reload. Fields match
 * `WorkloadLine`, but numbers are text and the two shares are percentages.
 */
const LineDraft = z.object({
  id: z.int().positive(),
  modelId: z.string().max(80),
  requestsPerMonth: typed,
  /** What the number above counts. Drafts saved before this existed are monthly. */
  requestsPer: z.enum(["month", "day"]).default("month"),
  avgInputTokens: typed,
  avgOutputTokens: typed,
  taskType: TaskType.or(z.literal("")),
  quality: Quality.or(z.literal("")),
  repeatedPrefixShare: typed,
  delayTolerantShare: typed,
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});
export type LineDraft = z.infer<typeof LineDraft>;

const Draft = z.object({ lines: z.array(LineDraft).min(1).max(MAX_WORKLOAD_LINES) });
export type Draft = z.infer<typeof Draft>;

export type LineErrors = Partial<Record<keyof WorkloadLine, string>>;

export const emptyLine = (id: number): LineDraft => ({
  id,
  modelId: "",
  requestsPerMonth: "",
  requestsPer: "month",
  avgInputTokens: "",
  avgOutputTokens: "",
  taskType: "",
  quality: "",
  repeatedPrefixShare: "",
  delayTolerantShare: "",
  alreadyCaching: false,
  alreadyBatching: false,
});

export const EMPTY_DRAFT: Draft = { lines: [emptyLine(1)] };

const SHARE_ERROR = "Enter a percentage from 0 to 100, or leave it blank.";
const ERRORS: Record<keyof WorkloadLine, string> = {
  modelId: "Choose the model you use today.",
  taskType: "Choose what the task is.",
  requestsPerMonth: "Enter a whole number from 1 to 1 billion, such as 40,000.",
  avgInputTokens: "Enter a whole number from 1 to 1 million, such as 3,000.",
  avgOutputTokens: "Enter a whole number from 1 to 128,000, such as 400.",
  quality: "Choose the quality you need.",
  repeatedPrefixShare: SHARE_ERROR,
  delayTolerantShare: SHARE_ERROR,
  alreadyCaching: "",
  alreadyBatching: "",
};

/** Reads "40000", "40,000", "40k" or "1.5m". Returns NaN for anything unclear. */
export function parseAmount(text: string): number {
  const match = /^(\d+|\d*\.\d+)([km]?)$/i.exec(text.replace(/[\s,]/g, ""));
  if (!match) return NaN;
  const [, digits, suffix] = match;
  // "40.000" could mean 40 or 40,000, so ask instead of guessing.
  if (digits.includes(".") && !suffix) return NaN;
  const scale = { "": 1, k: 1e3, m: 1e6 }[suffix.toLowerCase()]!;
  return Math.round(Number(digits) * scale);
}

/** The same 30-day month as the engine's caching estimate. */
export const DAYS_PER_MONTH = 30;

/** NaN if the number can't be read. */
export const monthlyRequests = (line: Pick<LineDraft, "requestsPerMonth" | "requestsPer">) =>
  parseAmount(line.requestsPerMonth) * (line.requestsPer === "day" ? DAYS_PER_MONTH : 1);

/** Percentage text to a fraction. Blank means 0, which claims no saving. */
export function parseShare(text: string): number {
  const digits = text.replace(/[\s%]/g, "");
  if (digits === "") return 0;
  return /^\d+(\.\d+)?$/.test(digits) ? Number(digits) / 100 : NaN;
}

/** Automatic caching is already in the bill, so there is nothing to ask. */
export const asksAboutCaching = (model?: CatalogModel) => !!model?.cache && !model.cache.automatic;
export const asksAboutBatching = (model?: CatalogModel) => !!model?.bands.some((band) => band.batchInput !== null);

export type ParsedLine = { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors };

/** Limits come from `WorkloadLine`, so the form and the API can't disagree. */
export function parseLine(line: LineDraft, models: CatalogModel[]): ParsedLine {
  const model = models.find((candidate) => candidate.id === line.modelId);
  const parsed = WorkloadLine.safeParse({
    modelId: model?.id,
    taskType: line.taskType,
    quality: line.quality,
    requestsPerMonth: monthlyRequests(line),
    avgInputTokens: parseAmount(line.avgInputTokens),
    avgOutputTokens: parseAmount(line.avgOutputTokens),
    repeatedPrefixShare: parseShare(line.repeatedPrefixShare),
    delayTolerantShare: parseShare(line.delayTolerantShare),
    // A box ticked for another model is hidden now, so it must not count.
    alreadyCaching: line.alreadyCaching && asksAboutCaching(model),
    alreadyBatching: line.alreadyBatching && asksAboutBatching(model),
  });
  if (parsed.success) return { ok: true, line: parsed.data };
  const fields = parsed.error.issues.map((issue) => issue.path[0] as keyof WorkloadLine);
  const errors: LineErrors = Object.fromEntries(fields.map((field) => [field, ERRORS[field]]));
  if (errors.requestsPerMonth && line.requestsPer === "day") {
    errors.requestsPerMonth = "Enter a whole number from 1 to 33 million, such as 1,500.";
  }
  return { ok: false, errors };
}

/** The reverse of `parseLine`, for numbers that didn't come from typing. */
export function draftFromLine(id: number, line: WorkloadLine): LineDraft {
  const percent = (share: number) => (share === 0 ? "" : String(Math.round(share * 1000) / 10));
  return {
    ...line,
    id,
    requestsPerMonth: formatCount(line.requestsPerMonth),
    requestsPer: "month",
    avgInputTokens: formatCount(line.avgInputTokens),
    avgOutputTokens: formatCount(line.avgOutputTokens),
    repeatedPrefixShare: percent(line.repeatedPrefixShare),
    delayTolerantShare: percent(line.delayTolerantShare),
  };
}

export const isEmptyDraft = (draft: Draft) => JSON.stringify(draft) === JSON.stringify(EMPTY_DRAFT);

/** Reads a saved draft. Anything unreadable gives an empty form, never an error. */
export function readDraft(saved: string | null): Draft {
  if (!saved) return EMPTY_DRAFT;
  try {
    return Draft.safeParse(JSON.parse(saved)).data ?? EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
}
