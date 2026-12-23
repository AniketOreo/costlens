import { describe, expect, it } from "vitest";
import { estimateTokens, roundEstimate } from "@/lib/workload/count-tokens";

/** Real counts from Google's token counter for gemini-3.5-flash-lite, taken on 23 December 2026. */
const COUNTED: [language: string, tokens: number, within: number, text: string][] = [
  [
    "English",
    55,
    0.05,
    "You are a helpful support assistant for an online furniture shop. Answer politely, in two or three short sentences. If you do not know the answer, say so and offer to pass the question to a person. Never promise a delivery date, and never offer a refund yourself.",
  ],
  [
    "German",
    42,
    0.2,
    "Sie sind ein freundlicher Kundendienstassistent für ein Möbelgeschäft. Beantworten Sie Fragen höflich und in kurzen Sätzen. Wenn Sie die Antwort nicht kennen, sagen Sie es ehrlich.",
  ],
  [
    "Hindi",
    41,
    0.1,
    "आप एक सहायक हैं। ग्राहक के सवाल का जवाब विनम्रता से और छोटे वाक्यों में दीजिए। अगर आपको जवाब नहीं पता है, तो साफ़ बताइए और किसी व्यक्ति से बात कराने की पेशकश कीजिए।",
  ],
  ["Chinese", 37, 0.1, "你是一家家具店的客服助理。请用简短、礼貌的句子回答顾客的问题。如果不知道答案，请如实说明，并提出转接人工客服。"],
];

describe("estimating tokens", () => {
  it.each(COUNTED)("stays close to a real count for %s", (_, tokens, within, text) => {
    expect(Math.abs(estimateTokens(text) / tokens - 1)).toBeLessThanOrEqual(within);
  });

  it("counts nothing in an empty text", () => {
    expect([estimateTokens(""), estimateTokens(" \n\t ")]).toEqual([0, 0]);
  });

  it("is shown to two significant figures, as it is no better than that", () => {
    expect([0, 1, 9, 55, 812, 1284, 23_456].map(roundEstimate)).toEqual([0, 1, 9, 55, 810, 1300, 23_000]);
  });
});
