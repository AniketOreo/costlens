const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const price = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

/** Whole dollars, with cents below $10 so that a small bill doesn't read as $0. */
export const formatUsd = (amount: number) => (amount > 0 && amount < 10 ? cents : whole).format(amount);

/** A price per 1M tokens, which can be a fraction of a cent. */
export const formatPrice = (amount: number) => price.format(amount);

export const formatCount = (count: number) => count.toLocaleString("en-US");
