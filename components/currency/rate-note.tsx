import { RATES_DATE, RATES_SOURCE } from "@/lib/currency/convert";
import { formatDate } from "@/lib/format";
import { useCurrency } from "./currency-store";

/** Says where a converted amount comes from. Nothing to say for dollars. */
export function RateNote() {
  const currency = useCurrency();
  if (currency === "USD") return null;
  return (
    <p className="mt-3 text-sm text-ink-soft">
      Converted from US dollars at the{" "}
      <a className="underline underline-offset-2" href={RATES_SOURCE} target="_blank" rel="noreferrer">
        European Central Bank rate
      </a>{" "}
      for {formatDate(RATES_DATE)}. Providers bill in dollars.
    </p>
  );
}
