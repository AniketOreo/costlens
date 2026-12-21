import { WorkloadLine } from "@/lib/contracts";
import type { CatalogModel } from "@/lib/pricing/types";
import type { IntakeDraft } from "./schema";

/** Keeps the reply short enough that it isn't cut off. Described in ARCHITECTURE.md. */
export const MAX_INTAKE_LINES = 6;

type DraftLine = IntakeDraft["lines"][number];
type Field<T> = { value: T | null; source: "stated" | "inferred" | "missing" };

const MISSING = { value: null, source: "missing" } as const;
const NUMBER_FIELDS = ["requestsPerMonth", "avgInputTokens", "avgOutputTokens"] as const;
const SHARE_FIELDS = ["repeatedPrefixShare", "delayTolerantShare"] as const;

/** A value with a "missing" source, or a missing value with any other source, is treated as missing. */
function consistent<T>(field: Field<T>): Field<T> {
  return field.value === null || field.source === "missing" ? MISSING : field;
}

/** Rounds token and request counts, then applies the form's own limits. */
function count(field: Field<number>, key: (typeof NUMBER_FIELDS)[number]): Field<number> {
  const checked = consistent(field);
  if (checked.value === null) return MISSING;
  const rounded = Math.round(checked.value);
  return WorkloadLine.shape[key].safeParse(rounded).success ? { ...checked, value: rounded } : MISSING;
}

function share(field: Field<number>): Field<number> {
  const checked = consistent(field);
  return checked.value !== null && checked.value >= 0 && checked.value <= 1 ? checked : MISSING;
}

function cleanLine(line: DraftLine, modelIds: Set<string>): DraftLine {
  const model = consistent(line.modelId);
  return {
    ...line,
    modelId: model.value !== null && modelIds.has(model.value) ? model : MISSING,
    modelMention: line.modelMention?.trim() || null,
    ...Object.fromEntries(NUMBER_FIELDS.map((key) => [key, count(line[key], key)])),
    ...Object.fromEntries(SHARE_FIELDS.map((key) => [key, share(line[key])])),
    taskType: consistent(line.taskType),
    quality: consistent(line.quality),
  } as DraftLine;
}

const FIELDS = ["modelId", "taskType", "quality", ...NUMBER_FIELDS, ...SHARE_FIELDS] as const;
const isEmpty = (line: DraftLine) => !line.modelMention && FIELDS.every((key) => line[key].value === null);

/**
 * The second check after the schema: one bad field becomes "missing" instead
 * of discarding a good draft. Returns null when nothing usable is left.
 */
export function cleanDraft(draft: IntakeDraft, models: CatalogModel[]): IntakeDraft | null {
  const modelIds = new Set(models.map((model) => model.id));
  const lines = draft.lines
    .map((line) => cleanLine(line, modelIds))
    .filter((line) => !isEmpty(line))
    .slice(0, MAX_INTAKE_LINES);
  return lines.length > 0 ? { lines } : null;
}

export type IntakeField = (typeof FIELDS)[number];
export const INTAKE_FIELDS = FIELDS;
