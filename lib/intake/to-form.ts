import { formatCount } from "@/lib/format";
import { emptyLine, type Draft, type LineDraft } from "@/lib/workload/draft";
import { INTAKE_FIELDS, type IntakeField } from "./clean";
import type { IntakeDraft } from "./schema";

export type FilledLine = {
  /** What the visitor called the model, when it isn't one we price. */
  modelMention: string | null;
  inferred: IntakeField[];
  missing: IntakeField[];
};

const percent = (share: number) => String(Math.round(share * 1000) / 10);

/** Puts a checked draft into the form. Missing values stay blank so the form asks for them. */
export function draftFromIntake(intake: IntakeDraft): { draft: Draft; filled: FilledLine[] } {
  const lines = intake.lines.map((line, index): LineDraft => {
    const number = (value: number | null) => (value === null ? "" : formatCount(value));
    const share = (value: number | null) => (value === null || value === 0 ? "" : percent(value));
    return {
      ...emptyLine(index + 1),
      modelId: line.modelId.value ?? "",
      taskType: line.taskType.value ?? "",
      quality: line.quality.value ?? "",
      requestsPerMonth: number(line.requestsPerMonth.value),
      avgInputTokens: number(line.avgInputTokens.value),
      avgOutputTokens: number(line.avgOutputTokens.value),
      repeatedPrefixShare: share(line.repeatedPrefixShare.value),
      delayTolerantShare: share(line.delayTolerantShare.value),
    };
  });
  const filled = intake.lines.map((line) => ({
    modelMention: line.modelId.value === null ? line.modelMention : null,
    inferred: INTAKE_FIELDS.filter((key) => line[key].source === "inferred"),
    missing: INTAKE_FIELDS.filter((key) => line[key].source === "missing"),
  }));
  return { draft: { lines }, filled };
}
