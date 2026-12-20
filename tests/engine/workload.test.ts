import { describe, expect, it } from "vitest";
import { MAX_WORKLOAD_LINES, Workload, type WorkloadLine } from "@/lib/contracts";

const line: WorkloadLine = {
  modelId: "claude-opus-5-5",
  requestsPerMonth: 200_000,
  avgInputTokens: 3000,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.6,
  delayTolerantShare: 0.25,
  alreadyCaching: false,
  alreadyBatching: false,
};
const accepts = (lines: unknown[]) => Workload.safeParse({ lines }).success;

describe("workload validation", () => {
  it("accepts a complete workload", () => {
    expect(accepts([line])).toBe(true);
  });

  it("rejects a percentage where a fraction is expected", () => {
    expect(accepts([{ ...line, repeatedPrefixShare: 60 }])).toBe(false);
  });

  it("rejects zero, negative and fractional request counts", () => {
    for (const requestsPerMonth of [0, -1, 1.5]) {
      expect(accepts([{ ...line, requestsPerMonth }])).toBe(false);
    }
  });

  it("rejects unknown fields, so private data can't reach a public report", () => {
    expect(accepts([{ ...line, company: "Acme" }])).toBe(false);
  });

  it("limits the number of lines", () => {
    expect(accepts([])).toBe(false);
    expect(accepts(Array(MAX_WORKLOAD_LINES).fill(line))).toBe(true);
    expect(accepts(Array(MAX_WORKLOAD_LINES + 1).fill(line))).toBe(false);
  });
});
