import { describe, expect, it } from "vitest";
import type { IntakeDraft } from "@/lib/intake/schema";
import { draftFromIntake } from "@/lib/intake/to-form";

const missing = { value: null, source: "missing" as const };
const intake: IntakeDraft = {
  lines: [
    {
      modelId: missing,
      modelMention: "GPT-4-class",
      requestsPerMonth: { value: 50_000, source: "stated" },
      avgInputTokens: { value: 2_000, source: "inferred" },
      avgOutputTokens: missing,
      taskType: { value: "chat", source: "stated" },
      quality: missing,
      repeatedPrefixShare: { value: 0.6, source: "stated" },
      delayTolerantShare: missing,
    },
  ],
};

describe("filling the form from a draft", () => {
  const { draft, filled } = draftFromIntake(intake);

  it("writes values the way a visitor would type them, and leaves the rest blank", () => {
    expect(draft.lines[0]).toMatchObject({
      id: 1,
      modelId: "",
      requestsPerMonth: "50,000",
      avgInputTokens: "2,000",
      avgOutputTokens: "",
      taskType: "chat",
      quality: "",
      repeatedPrefixShare: "60",
      delayTolerantShare: "",
      alreadyCaching: false,
      alreadyBatching: false,
    });
  });

  it("lists what was estimated and what is still needed", () => {
    expect(filled[0]).toEqual({
      modelMention: "GPT-4-class",
      inferred: ["avgInputTokens"],
      missing: ["modelId", "quality", "avgOutputTokens", "delayTolerantShare"],
    });
  });
});
