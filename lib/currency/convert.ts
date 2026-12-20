import rates from "./rates.json" with { type: "json" };

/** Everything is calculated in US dollars. Other currencies are for display only. */
export const CURRENCIES = {
  USD: "US dollar",
  EUR: "Euro",
  GBP: "British pound",
  INR: "Indian rupee",
  JPY: "Japanese yen",
  AUD: "Australian dollar",
  CAD: "Canadian dollar",
  SGD: "Singapore dollar",
  BRL: "Brazilian real",
} as const;
export type Currency = keyof typeof CURRENCIES;

export const isCurrency = (code: string | null): code is Currency => code !== null && Object.hasOwn(CURRENCIES, code);

/** The European Central Bank's reference rates, refreshed with `npm run update:rates`. */
export const RATES_DATE = rates.date;
export const RATES_SOURCE =
  "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html";

/** The bank quotes every currency against the euro, so dollars go through euros. */
export const fromUsd = (usd: number, currency: Currency) => (usd / rates.perEuro.USD) * rates.perEuro[currency];

const formatters = new Map<string, Intl.NumberFormat>();

/** Whole units, with cents below 10 so that a small bill doesn't read as zero. */
export function formatMoney(usd: number, currency: Currency): string {
  const amount = fromUsd(usd, currency);
  const small = amount > 0 && amount < 10;
  const key = `${currency}${small}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    // Indian English groups digits in lakhs, as in ₹3,69,256.
    formatter = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      ...(!small && { maximumFractionDigits: 0 }),
    });
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}
