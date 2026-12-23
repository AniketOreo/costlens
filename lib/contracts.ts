import { z } from "zod";

// Zod otherwise tests whether it may compile code at run time, which our security policy blocks and reports.
z.config({ jitless: true });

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

/** 96 random bits as base64url, so a report's address can't be guessed. */
export const PublicId = z.string().regex(/^[A-Za-z0-9_-]{16}$/);

export const ReportRequest = z.strictObject({ workload: Workload });

export type SavedReport = {
  publicId: string;
  url: string;
  currentMonthlyUsd: number;
  optimisedMonthlyUsd: number;
};

export const LeadIntent = z.enum(["save", "call", "price_alert"]);
export type LeadIntent = z.infer<typeof LeadIntent>;

export const SPEND_BANDS = ["under_100", "100_1k", "1k_10k", "10k_50k", "over_50k"] as const;

export const LeadRequest = z.strictObject({
  publicId: PublicId,
  email: z.email().max(254),
  intent: LeadIntent,
  company: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().min(1).max(80).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  /** A field people never see. A bot that fills it in is thanked, and nothing is saved. */
  website: z.string().max(200).optional(),
});
export type LeadRequest = z.infer<typeof LeadRequest>;
