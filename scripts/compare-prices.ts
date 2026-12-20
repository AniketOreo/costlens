import type { CatalogModel } from "../lib/pricing/types.ts";

const FIELDS = ["input", "output", "cacheRead", "cacheWrite", "batchInput", "batchOutput"] as const;

/** USD per 1M tokens, from a community price list. Undefined means not listed. */
export type ReferencePrice = Partial<Record<(typeof FIELDS)[number], number>> & { retiresOn?: string };

const same = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 1e-6;

/** Differences for a person to check on the official page. Never a reason to copy the reference. */
export function comparePrices(model: CatalogModel, reference: ReferencePrice): string[] {
  const differences = FIELDS.flatMap((field) => {
    const ours = model.bands[0][field];
    const theirs = reference[field];
    if (theirs === undefined || (ours !== null && same(ours, theirs))) return [];
    return [`${field}: ours ${ours ?? "none"}, theirs ${theirs}`];
  });
  if (reference.retiresOn && reference.retiresOn !== model.retiresOn) {
    differences.push(`retirement: ours ${model.retiresOn ?? "none"}, theirs ${reference.retiresOn}`);
  }
  return differences;
}
