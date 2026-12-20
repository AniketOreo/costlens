"use client";

import { CURRENCIES, type Currency } from "@/lib/currency/convert";
import { saveCurrency, useCurrency } from "./currency-store";

export function CurrencyPicker() {
  return (
    <select
      aria-label="Currency"
      className="select select-end w-fit border border-ink-soft bg-white py-2 pr-9 pl-2.5 font-medium sm:pl-3"
      value={useCurrency()}
      onChange={(event) => saveCurrency(event.target.value as Currency)}
    >
      {Object.entries(CURRENCIES).map(([code, name]) => (
        <option key={code} value={code} data-note={name}>
          {code}
        </option>
      ))}
    </select>
  );
}
