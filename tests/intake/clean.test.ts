import { describe, expect, it } from "vitest";
import { cleanDraft, MAX_INTAKE_LINES } from "@/lib/intake/clean";
import type { IntakeDraft } from "@/lib/intake/schema";
import { CATALOG } from "@/lib/pricing/catalog";

type Line = IntakeDraft["lines"][number];
const stated = <T>(value: T) => ({ value, source: "stated" as const });
const missing = { value: null, source: "missing" as const };

const line = (changes: Partial<Line> = {}): Line => ({
  modelId: stated("gpt-5.5"),
  modelMention: "GPT-5.5",
  requestsPerMonth: stated(50_000),
  avgInputTokens: stated(2_000),
  avgOutputTokens: stated(300),
  taskType: stated("chat"),
  quality: missing,
  repeatedPrefixShare: stated(0.6),
  delayTolerantShare: missing,
  ...changes,
});
const clean = (...lines: Line[]) => cleanDraft({ lines }, CATALOG.models);
const first = (changes: Partial<Line>) => clean(line(changes))!.lines[0];

describe("checking the AI's draft", () => {
  it("keeps a sound line as it is", () => {
    expect(clean(line())).toEqual({ lines: [line()] });
  });

  it("drops a model we don't price, but keeps the visitor's words", () => {
    const result = first({ modelId: stated("gpt-4-turbo"), modelMention: "GPT-4 Turbo" });
    expect(result.modelId).toEqual(missing);
    expect(result.modelMention).toBe("GPT-4 Turbo");
  });

  it("empties numbers outside the form's limits", () => {
    const result = first({ requestsPerMonth: stated(0), avgOutputTokens: stated(500_000), repeatedPrefixShare: stated(60) });
    expect(result.requestsPerMonth).toEqual(missing);
    expect(result.avgOutputTokens).toEqual(missing);
    expect(result.repeatedPrefixShare).toEqual(missing);
  });

  it("rounds counts to whole numbers", () => {
    expect(first({ avgInputTokens: { value: 1999.6, source: "inferred" } }).avgInputTokens).toEqual({
      value: 2000,
      source: "inferred",
    });
  });

  it("treats a value marked missing, or a missing value marked stated, as missing", () => {
    const result = first({ requestsPerMonth: { value: 50_000, source: "missing" }, taskType: { value: null, source: "stated" } });
    expect(result.requestsPerMonth).toEqual(missing);
    expect(result.taskType).toEqual(missing);
  });

  it("drops empty lines and keeps at most six", () => {
    const empty = line({
      modelId: missing, modelMention: null, requestsPerMonth: missing, avgInputTokens: missing,
      avgOutputTokens: missing, taskType: missing, repeatedPrefixShare: missing,
    });
    expect(clean(empty, ...Array.from({ length: 8 }, () => line()))!.lines).toHaveLength(MAX_INTAKE_LINES);
  });

  it("fails when nothing usable is left", () => {
    expect(clean()).toBeNull();
    expect(clean(line({
      modelId: stated("unknown"), modelMention: " ", requestsPerMonth: missing, avgInputTokens: missing,
      avgOutputTokens: missing, taskType: missing, repeatedPrefixShare: missing,
    }))).toBeNull();
  });
});
