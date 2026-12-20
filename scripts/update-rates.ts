/**
 * Replaces our exchange rates with the European Central Bank's latest ones.
 * Run with `npm run update:rates`, then commit the changed file.
 */
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const FILE = new URL("../lib/currency/rates.json", import.meta.url);

const response = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`${SOURCE} returned ${response.status}`);
const xml = await response.text();

const date = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1];
if (!date) throw new Error("The bank's file has no date, so its format may have changed.");

const current = JSON.parse(readFileSync(FILE, "utf8")) as { perEuro: Record<string, number> };
const perEuro = Object.fromEntries(
  Object.keys(current.perEuro).map((code) => {
    const rate = code === "EUR" ? 1 : Number(new RegExp(`currency=['"]${code}['"]\\s+rate=['"]([\\d.]+)`).exec(xml)?.[1]);
    if (!(rate > 0)) throw new Error(`The bank's file has no rate for ${code}.`);
    return [code, rate];
  }),
);

writeFileSync(FILE, `${JSON.stringify({ date, perEuro }, null, 2)}\n`);
console.log(`Saved the rates for ${date}.`);
