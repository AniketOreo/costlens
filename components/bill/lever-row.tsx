import type { ReactNode } from "react";
import type { Lever } from "@/lib/engine/types";
import { Amount } from "./amount";

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Switch to a model that still fits the task",
  routing: "Send easy requests to a small model",
  batch: "Batch the work that can wait",
  caching: "Cache the part of the prompt that repeats",
};

/** One change on the bill: what it saves, and how far it shrinks the bill left by the change above. */
export function LeverRow({
  lever,
  today,
  after,
  saving,
  children,
}: {
  lever: Lever;
  today: number;
  after: number;
  saving: number;
  children?: ReactNode;
}) {
  const width = (amount: number) => `${today > 0 ? (amount / today) * 100 : 0}%`;
  return (
    <li className="border-b border-ledger-line py-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <span>{LEVER_LABELS[lever]}</span>
        <span className={`shrink-0 ${saving > 0 ? "font-semibold" : "text-ink-soft"}`}>
          {saving > 0 && "−"}
          <Amount value={saving} />
        </span>
      </div>
      <div aria-hidden="true" className="mt-2 flex h-4">
        <div className="bar bg-ink" style={{ width: width(after) }} />
        <div className="bar bg-marker" style={{ width: width(saving) }} />
      </div>
      {children}
    </li>
  );
}
