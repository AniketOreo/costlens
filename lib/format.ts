const price = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

/** A price per 1M tokens in US dollars, as the provider publishes it. It can be a fraction of a cent. */
export const formatPrice = (amount: number) => price.format(amount);

export const formatCount = (count: number) => count.toLocaleString("en-US");

const longDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** An ISO date such as 2026-12-18, written as 18 December 2026. */
export const formatDate = (date: string) => longDate.format(new Date(date));
