import { describe, expect, it } from "vitest";
import { CURRENCIES, formatMoney, fromUsd, isCurrency, RATES_DATE, type Currency } from "@/lib/currency/convert";
import rates from "@/lib/currency/rates.json";

describe("currencies", () => {
  it("leaves dollars exactly as calculated", () => {
    expect(fromUsd(4000, "USD")).toBeCloseTo(4000, 9);
    expect([4000, 448.34, 3.07, 0].map((usd) => formatMoney(usd, "USD"))).toEqual(["$4,000", "$448", "$3.07", "$0"]);
  });

  it("converts through the euro, as the bank quotes it", () => {
    expect(fromUsd(rates.perEuro.USD, "EUR")).toBeCloseTo(1, 9);
    expect(fromUsd(rates.perEuro.USD, "INR")).toBeCloseTo(rates.perEuro.INR, 9);
  });

  it("writes amounts the way each currency is written", () => {
    const usd = (amount: number, currency: Currency) => (amount / rates.perEuro[currency]) * rates.perEuro.USD;
    expect(formatMoney(usd(369_256, "INR"), "INR")).toBe("₹3,69,256");
    expect(formatMoney(usd(5, "JPY"), "JPY")).toBe("¥5");
    expect(formatMoney(usd(5, "GBP"), "GBP")).toBe("£5.00");
  });

  it("has a dated rate for every currency offered", () => {
    expect(Object.keys(rates.perEuro).sort()).toEqual(Object.keys(CURRENCIES).sort());
    expect(Object.values(rates.perEuro).every((rate) => rate > 0)).toBe(true);
    expect(RATES_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("ignores a saved currency it doesn't know", () => {
    expect(["INR", "XYZ", "toString", null].map(isCurrency)).toEqual([true, false, false, false]);
  });
});
