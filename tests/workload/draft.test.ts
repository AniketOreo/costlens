import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/pricing/catalog";
import {
  draftFromLine,
  EMPTY_DRAFT,
  parseAmount,
  parseLine,
  parseShare,
  readDraft,
  type LineDraft,
} from "@/lib/workload/draft";
import { EXAMPLE_LINE } from "@/lib/workload/example";

const line: LineDraft = {
  id: 1,
  modelId: "claude-opus-5-5",
  requestsPerMonth: "200,000",
  avgInputTokens: "3k",
  avgOutputTokens: "400",
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: "60",
  delayTolerantShare: "",
  alreadyCaching: true,
  alreadyBatching: true,
};
const parse = (draft: LineDraft) => parseLine(draft, CATALOG.models);

describe("reading typed numbers", () => {
  it("accepts the ways people write large numbers", () => {
    expect(["40000", "40,000", "2,00,000", "40 000", "40k", "1.5M"].map(parseAmount)).toEqual([
      40_000, 40_000, 200_000, 40_000, 40_000, 1_500_000,
    ]);
  });

  it("refuses to guess at unclear numbers", () => {
    for (const text of ["", "40.000", "-5", "about 40", "1e6", "k"]) expect(parseAmount(text)).toBeNaN();
  });

  it("turns percentages into fractions, and blank into none", () => {
    expect(["60", "12.5%", "100", ""].map(parseShare)).toEqual([0.6, 0.125, 1, 0]);
    expect(parseShare("half")).toBeNaN();
  });
});

describe("checking a draft", () => {
  it("turns a complete draft into a workload", () => {
    expect(parse(line)).toEqual({
      ok: true,
      line: {
        modelId: "claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 3000,
        avgOutputTokens: 400,
        taskType: "chat",
        quality: "good_enough",
        repeatedPrefixShare: 0.6,
        delayTolerantShare: 0,
        alreadyCaching: true,
        alreadyBatching: true,
      },
    });
  });

  it("names every field that needs fixing", () => {
    const result = parse({ ...line, modelId: "", requestsPerMonth: "0", repeatedPrefixShare: "101" });
    if (result.ok) throw new Error("expected errors");
    expect(Object.keys(result.errors).sort()).toEqual(["modelId", "repeatedPrefixShare", "requestsPerMonth"]);
  });

  it("asks again for a model that has left the catalog", () => {
    expect(parse({ ...line, modelId: "gone" })).toMatchObject({ ok: false, errors: { modelId: expect.stringContaining("model") } });
  });

  it("ignores ticked boxes that the chosen model doesn't show", () => {
    // OpenAI caches automatically, and Together has no batch discount.
    expect(parse({ ...line, modelId: "gpt-6.2-sol" })).toMatchObject({
      line: { alreadyCaching: false, alreadyBatching: true },
    });
    expect(parse({ ...line, modelId: "together/glm-5.3-flash" })).toMatchObject({
      line: { alreadyBatching: false },
    });
  });
});

describe("filling in the form from the landing page", () => {
  it("gives back exactly the same workload", () => {
    for (const shares of [{}, { repeatedPrefixShare: 0, delayTolerantShare: 0.55 }]) {
      const example = { ...EXAMPLE_LINE, ...shares };
      expect(parse(draftFromLine(1, example))).toEqual({ ok: true, line: example });
    }
  });
});

describe("restoring a saved draft", () => {
  it("restores half-finished entries exactly as typed", () => {
    const draft = { lines: [{ ...line, requestsPerMonth: "40.0", modelId: "" }] };
    expect(readDraft(JSON.stringify(draft))).toEqual(draft);
  });

  it("starts empty when nothing usable is saved", () => {
    for (const saved of [null, "", "{", "null", '{"lines":[]}', '{"lines":[{"id":1}]}']) {
      expect(readDraft(saved)).toEqual(EMPTY_DRAFT);
    }
  });
});
