import { describe, expect, it } from "vitest";
import { IntakeDraft, IntakeRequest, MAX_DESCRIPTION_LENGTH } from "@/lib/intake/schema";

const stated = <T>(value: T) => ({ value, source: "stated" });
const missing = { value: null, source: "missing" };

const draftLine = {
  modelId: missing,
  modelMention: "GPT-4-class",
  requestsPerMonth: stated(40_000),
  avgInputTokens: missing,
  avgOutputTokens: missing,
  taskType: stated("chat"),
  quality: missing,
  repeatedPrefixShare: missing,
  delayTolerantShare: missing,
};
const accepts = (line: unknown) => IntakeDraft.safeParse({ lines: [line] }).success;

describe("LLM output validation", () => {
  it("accepts a draft that leaves unknown values empty", () => {
    expect(accepts(draftLine)).toBe(true);
  });

  it("rejects a task type we don't support", () => {
    expect(accepts({ ...draftLine, taskType: stated("image_generation") })).toBe(false);
  });

  it("rejects numbers sent as text", () => {
    expect(accepts({ ...draftLine, requestsPerMonth: stated("40k") })).toBe(false);
  });

  it("rejects a reply with a field left out", () => {
    expect(accepts({ ...draftLine, quality: undefined })).toBe(false);
  });
});

describe("description limits", () => {
  const accepted = (length: number) =>
    IntakeRequest.safeParse({ description: "a".repeat(length) }).success;

  it("rejects text that is too short or too long before any money is spent", () => {
    expect(accepted(9)).toBe(false);
    expect(accepted(MAX_DESCRIPTION_LENGTH)).toBe(true);
    expect(accepted(MAX_DESCRIPTION_LENGTH + 1)).toBe(false);
  });
});
