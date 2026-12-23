"use client";

import { useId, useState } from "react";
import { useMoney } from "@/components/currency/currency-store";
import type { WorkloadLine } from "@/lib/contracts";
import { compareModels } from "@/lib/engine/calculate";
import { bandFor } from "@/lib/engine/cost";
import type { ComparedModel, LineResult } from "@/lib/engine/types";
import { formatPrice } from "@/lib/format";
import { PROVIDER_NAMES } from "@/lib/pricing/providers";
import type { Catalog, CatalogModel, Provider } from "@/lib/pricing/types";
import { fitText, meetsQualityBar, modelById } from "@/lib/results/explain";

type SortKey = "switchOnly" | "afterChanges";
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "switchOnly", label: "Switch only" },
  { key: "afterChanges", label: "After every change" },
];

const control = "select min-h-11 w-full border border-ink-soft bg-white py-2 pr-10 pl-3 transition-colors hover:border-ink";

/** Every model we price, on this workload. Closed at first, because the three best options come first. */
export function AllModels({ result, catalog, position }: { result: LineResult; catalog: Catalog; position: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="mt-6">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="min-h-11 cursor-pointer border border-ink px-4 font-medium transition-colors hover:bg-ledger active:bg-ledger-line"
      >
        {open ? "Hide the full comparison" : `Compare all ${catalog.models.length} models`}
        <span className="sr-only"> for workload {position}</span>
      </button>
      <div id={id}>{open && <Comparison result={result} catalog={catalog} position={position} />}</div>
    </div>
  );
}

function Comparison({ result, catalog, position }: { result: LineResult; catalog: Catalog; position: number }) {
  const id = useId();
  const [provider, setProvider] = useState<Provider | "all">("all");
  const [onlySuitable, setOnlySuitable] = useState(true);
  const [sort, setSort] = useState<{ key: SortKey; dearestFirst: boolean }>({ key: "afterChanges", dearestFirst: false });

  const { line, recommendation } = result;
  const all = compareModels(line, catalog);
  const suitable = all.filter(meetsQualityBar);
  const rows = (onlySuitable ? suitable : all).filter(
    ({ modelId }) => provider === "all" || modelById(catalog, modelId).provider === provider,
  );
  const priced = rows.filter((row) => row.costs !== null);
  const sorted = [
    ...priced.sort((a, b) => (a.costs![sort.key] - b.costs![sort.key]) * (sort.dearestFirst ? -1 : 1)),
    ...rows.filter((row) => row.costs === null),
  ];
  const longest = Math.max(...priced.map((row) => row.costs!.afterChanges));

  return (
    <div className="mt-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <div>
          <label htmlFor={`${id}-show`} className="mb-1.5 block font-medium">
            Show
          </label>
          <select
            id={`${id}-show`}
            className={control}
            value={onlySuitable ? "suitable" : "all"}
            onChange={(event) => setOnlySuitable(event.target.value === "suitable")}
          >
            <option value="suitable">Models that meet your quality bar ({suitable.length})</option>
            <option value="all">Every model ({all.length})</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-provider`} className="mb-1.5 block font-medium">
            Provider
          </label>
          <select
            id={`${id}-provider`}
            className={control}
            value={provider}
            onChange={(event) => setProvider(event.target.value as Provider | "all")}
          >
            <option value="all">All providers</option>
            {(Object.keys(PROVIDER_NAMES) as Provider[]).map((key) => (
              <option key={key} value={key}>
                {PROVIDER_NAMES[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <p role="status" className="mt-6">
          No model from this provider meets your quality bar. Show every model to see its prices.
        </p>
      ) : (
        <table className="mt-6 w-full table-fixed border-collapse text-left">
          <caption className="mb-2 text-left font-semibold">What workload {position} would cost a month on each model</caption>
          <thead>
            <tr className="border-b-2 border-ink align-bottom text-sm text-ink-soft">
              <th scope="col" className="py-2 pr-3 font-medium">
                Model and price per 1M tokens
              </th>
              <th scope="col" className="w-[30%] py-2 pr-3 font-medium max-md:hidden">
                Fit for this task
              </th>
              {COLUMNS.map((column) => {
                const active = sort.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.dearestFirst ? "descending" : "ascending") : undefined}
                    className="w-[25%] p-0 text-right font-medium md:w-[18%]"
                  >
                    <button
                      type="button"
                      onClick={() => setSort({ key: column.key, dearestFirst: active && !sort.dearestFirst })}
                      className={`inline-flex min-h-11 cursor-pointer items-end justify-end gap-1.5 py-2 text-right underline-offset-4 hover:underline ${active ? "font-semibold text-ink" : ""}`}
                    >
                      {column.label}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 10 6"
                        className={`mb-1.5 h-1.5 w-2.5 shrink-0 fill-none stroke-current stroke-2 transition-transform motion-reduce:transition-none ${active ? "" : "opacity-0"} ${sort.dearestFirst ? "" : "rotate-180"}`}
                      >
                        <path d="m1 1 4 4 4-4" />
                      </svg>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <Row
                key={row.modelId}
                row={row}
                model={modelById(catalog, row.modelId)}
                line={line}
                pick={row.modelId === recommendation.modelId}
                share={row.costs && longest > 0 ? row.costs.afterChanges / longest : 0}
              />
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 max-w-prose text-sm text-ink-soft">
        “Switch only” changes the model and nothing else. “After every change” adds the split, batch and cache savings
        each model allows, so the lowest price isn’t always the lowest bill.
      </p>
    </div>
  );
}

function Row({
  row,
  model,
  line,
  pick,
  share,
}: {
  row: ComparedModel;
  model: CatalogModel;
  line: WorkloadLine;
  pick: boolean;
  /** Of the dearest bill shown, for the length of the bar. */
  share: number;
}) {
  const money = useMoney();
  const band = bandFor(model, line);
  const fit = fitText(row, model, pick);
  return (
    <tr className={`border-b border-ledger-line align-top ${pick ? "bg-ledger" : ""}`}>
      <th scope="row" className="py-3 pr-3 pl-2 font-semibold wrap-break-word">
        {model.name}
        <span className="block text-sm font-normal text-ink-soft tabular-nums">
          {formatPrice(band.input)} in, {formatPrice(band.output)} out
        </span>
        <span className="mt-1 block text-sm font-normal md:hidden">{fit}</span>
      </th>
      <td className="py-3 pr-3 max-md:hidden">{fit}</td>
      {row.costs ? (
        <>
          <td className="py-3 pl-1 text-right tabular-nums">{money(row.costs.switchOnly)}</td>
          <td className="py-3 pr-2 pl-1 text-right font-semibold tabular-nums">
            {money(row.costs.afterChanges)}
            <span aria-hidden="true" className="mt-1.5 flex h-1.5 justify-end">
              <span
                className={`min-w-0.5 ${pick ? "bg-marker outline outline-ink" : "bg-ink-soft"}`}
                style={{ width: `${share * 100}%` }}
              />
            </span>
          </td>
        </>
      ) : (
        <td colSpan={2} className="py-3 pr-2 text-right text-ink-soft">
          Not possible
        </td>
      )}
    </tr>
  );
}
