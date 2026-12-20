import { useSyncExternalStore } from "react";
import { formatMoney, isCurrency, type Currency } from "@/lib/currency/convert";

const KEY = "costlens.currency";

let current: Currency | undefined;
const listeners = new Set<() => void>();

function load(): Currency {
  try {
    const saved = localStorage.getItem(KEY);
    return isCurrency(saved) ? saved : "USD";
  } catch {
    return "USD"; // Storage is blocked. The choice lasts until the page closes.
  }
}

export function saveCurrency(currency: Currency) {
  current = currency;
  try {
    localStorage.setItem(KEY, currency);
  } catch {
    // Blocked or full, as above.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

/** The currency chosen in this browser. The server renders US dollars. */
export const useCurrency = () =>
  useSyncExternalStore(
    subscribe,
    () => (current ??= load()),
    () => "USD" as const,
  );

/** Formats a US dollar amount in the chosen currency. */
export function useMoney() {
  const currency = useCurrency();
  return (usd: number) => formatMoney(usd, currency);
}
