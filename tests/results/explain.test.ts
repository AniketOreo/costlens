import { describe, expect, it } from "vitest";
import type { WorkloadLine } from "@/lib/contracts";
import { calculateReport } from "@/lib/engine/calculate";
import { CATALOG } from "@/lib/pricing/catalog";
import type { Catalog } from "@/lib/pricing/types";
import { changesFor, lineReason } from "@/lib/results/explain";
import { EXAMPLE_LINE } from "@/lib/workload/example";

const only = (...ids: string[]): Catalog => ({
  ...CATALOG,
  models: CATALOG.models.filter((model) => ids.includes(model.id)),
});
const explain = (changes: Partial<WorkloadLine> = {}, catalog: Catalog = CATALOG) => {
  const [result] = calculateReport({ lines: [{ ...EXAMPLE_LINE, ...changes }] }, catalog).lines;
  return { reason: lineReason(result, catalog), changes: changesFor(result, catalog) };
};

describe("the reason for a recommendation", () => {
  it("names the new model, its tier and both prices", () => {
    const { reason, changes } = explain();
    expect(reason).toBe(
      "GPT-6.1 Terra is rated strong for chat, which meets “Good enough is fine”, and costs $1.00 in and $5.00 out per million tokens, against $4.00 and $20.00 for Claude Opus 5.5, and the easiest 30% of requests go to Mistral 5 Nano.",
    );
    expect(changes).toEqual([
      "Switch to GPT-6.1 Terra",
      "Send the easiest 30% of requests to Mistral 5 Nano",
      "Batch the 25% of requests that can wait",
      "Cache the part of the prompt that repeats",
    ]);
  });

  it("explains a split that keeps the current model", () => {
    const { reason } = explain({ modelId: "claude-sonnet-5-5" }, only("claude-sonnet-5-5", "claude-haiku-5-5"));
    expect(reason).toBe(
      "You keep Claude Sonnet 5.5, and the easiest 30% of requests go to Claude Haiku 5.5, which is rated capable for simple work for chat.",
    );
  });

  it("explains savings that come only from discounts", () => {
    const { reason, changes } = explain({ quality: "frontier" }, only("claude-opus-5-5"));
    expect(reason).toBe(
      "Nothing cheaper meets “Must stay frontier” for chat, so you keep Claude Opus 5.5 and batch the requests that can wait and cache the repeated prompt.",
    );
    expect(changes).toHaveLength(2);
  });

  it("says so when there is nothing to change", () => {
    const { reason, changes } = explain(
      { quality: "frontier", repeatedPrefixShare: 0, delayTolerantShare: 0 },
      only("claude-opus-5-5"),
    );
    expect(reason).toBe("Claude Opus 5.5 is already the cheapest option we found that meets “Must stay frontier” for chat.");
    expect(changes).toEqual([]);
  });

  it("can explain every model, task and quality", () => {
    for (const model of CATALOG.models) {
      for (const taskType of ["chat", "code_generation", "agentic", "rag_qa"] as const) {
        for (const quality of ["frontier", "good_enough", "cheapest"] as const) {
          const { reason } = explain({ modelId: model.id, taskType, quality });
          expect(reason).toMatch(/^[A-Z].*\.$/);
          expect(reason).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });
});
