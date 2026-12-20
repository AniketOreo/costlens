import { z } from "zod";

/** Shared by the form, the API and the engine. Described in docs/api.md. */

export const TaskType = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
]);
export type TaskType = z.infer<typeof TaskType>;

export const Quality = z.enum(["frontier", "good_enough", "cheapest"]);
export type Quality = z.infer<typeof Quality>;

/** A fraction from 0 to 1, not a percentage. */
const share = z.number().min(0).max(1);

export const WorkloadLine = z.strictObject({
  /** Checked against the catalog separately. Implies the provider. */
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.int().min(1).max(1_000_000_000),
  avgInputTokens: z.int().min(1).max(1_000_000),
  avgOutputTokens: z.int().min(1).max(128_000),
  taskType: TaskType,
  quality: Quality,
  repeatedPrefixShare: share,
  delayTolerantShare: share,
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});
export type WorkloadLine = z.infer<typeof WorkloadLine>;

export const MAX_WORKLOAD_LINES = 10;

export const Workload = z.strictObject({
  lines: z.array(WorkloadLine).min(1).max(MAX_WORKLOAD_LINES),
});
export type Workload = z.infer<typeof Workload>;
