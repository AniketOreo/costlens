import { z } from "zod";
import { Quality, TaskType } from "@/lib/contracts";

export const MAX_DESCRIPTION_LENGTH = 2000;

export const IntakeRequest = z.strictObject({
  description: z.string().trim().min(10).max(MAX_DESCRIPTION_LENGTH),
});

/** Null means the visitor didn't say. An empty field beats an invented number. */
const field = <T extends z.ZodType>(value: T) =>
  z.strictObject({
    value: value.nullable(),
    source: z.enum(["stated", "inferred", "missing"]),
  });

/** What the LLM must return. Reviewed by the visitor before any cost is calculated. */
export const IntakeDraft = z.strictObject({
  lines: z.array(
    z.strictObject({
      modelId: field(z.string()),
      /** The visitor's own words, such as "GPT-4-class". */
      modelMention: z.string().nullable(),
      requestsPerMonth: field(z.number()),
      avgInputTokens: field(z.number()),
      avgOutputTokens: field(z.number()),
      taskType: field(TaskType),
      quality: field(Quality),
      repeatedPrefixShare: field(z.number()),
      delayTolerantShare: field(z.number()),
    }),
  ),
});
export type IntakeDraft = z.infer<typeof IntakeDraft>;
