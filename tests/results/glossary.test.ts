import { describe, expect, it } from "vitest";
import { findTerms } from "@/lib/results/glossary";

describe("terms in a sentence", () => {
  it("marks each known term once, in order, and keeps every character", () => {
    const text =
      "GPT-6.1 Terra is rated strong for chat, which meets your quality bar, and costs $1.00 in per million tokens, and the easiest 30% of requests go to Mistral 5 Nano.";
    const pieces = findTerms(text);
    expect(pieces.map((piece) => (typeof piece === "string" ? piece : piece.text)).join("")).toBe(text);
    expect(pieces.filter((piece) => typeof piece !== "string")).toEqual([
      { key: "tier", text: "rated strong" },
      { key: "qualityBar", text: "quality bar" },
      { key: "tokens", text: "per million tokens" },
      { key: "routing", text: "the easiest 30% of requests" },
    ]);
  });

  it("only looks for the terms it is given", () => {
    expect(findTerms("Batch the work that can wait", ["caching"])).toEqual(["Batch the work that can wait"]);
    expect(findTerms("Cache the part of the prompt that repeats", ["caching"])).toEqual([
      { key: "caching", text: "Cache" },
      " the part of the prompt that repeats",
    ]);
  });

  it("leaves text with no terms alone", () => {
    expect(findTerms("Keep what you have.")).toEqual(["Keep what you have."]);
  });
});
