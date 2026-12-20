"use client";

import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { RESULTS_HEADING_ID, ResultsSummary } from "@/components/results/summary";
import { MAX_WORKLOAD_LINES, type WorkloadLine } from "@/lib/contracts";
import { calculateReport } from "@/lib/engine/calculate";
import type { CostReport } from "@/lib/engine/types";
import { CATALOG } from "@/lib/pricing/catalog";
import { EMPTY_DRAFT, emptyLine, parseDraft, type Draft, type LineDraft } from "@/lib/workload/draft";
import { saveDraft, useDraft } from "./draft-store";
import { fieldId, headingId, WorkloadLineFields } from "./workload-line";

/** Reading order, so focus goes to the first problem on the page. */
const FIELD_ORDER: (keyof WorkloadLine)[] = [
  "modelId",
  "taskType",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "quality",
  "repeatedPrefixShare",
  "delayTolerantShare",
];

const focus = (id: string) => document.getElementById(id)?.focus();

export function WorkloadForm() {
  const draft = useDraft();
  const [checked, setChecked] = useState(false);
  const [report, setReport] = useState<CostReport | null>(null);

  const parsed = parseDraft(draft, CATALOG.models);
  // Errors wait for the first attempt, then clear as each field is fixed.
  const errors = checked && !parsed.ok ? parsed.errors : {};
  const errorCount = Object.values(errors).reduce((total, line) => total + Object.keys(line).length, 0);
  const isEmpty = JSON.stringify(draft) === JSON.stringify(EMPTY_DRAFT);

  /** An old result must never sit under new numbers. */
  function update(next: Draft, focusId?: string) {
    flushSync(() => {
      saveDraft(next);
      setReport(null);
    });
    if (focusId) focus(focusId);
  }

  function change(id: number, changes: Partial<LineDraft>) {
    update({ lines: draft.lines.map((line) => (line.id === id ? { ...line, ...changes } : line)) });
  }

  function add() {
    const id = Math.max(...draft.lines.map((line) => line.id)) + 1;
    setChecked(false);
    update({ lines: [...draft.lines, emptyLine(id)] }, headingId(id));
  }

  function remove(index: number) {
    const lines = draft.lines.toSpliced(index, 1);
    update({ lines }, headingId(lines[Math.max(index - 1, 0)].id));
  }

  function startOver() {
    if (!window.confirm("Clear everything you’ve entered?")) return;
    setChecked(false);
    update(EMPTY_DRAFT, headingId(1));
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (parsed.ok) {
      flushSync(() => setReport(calculateReport(parsed.workload, CATALOG)));
      focus(RESULTS_HEADING_ID);
      return;
    }
    flushSync(() => setChecked(true));
    const line = draft.lines.find(({ id }) => parsed.errors[id])!;
    focus(fieldId(line.id, FIELD_ORDER.find((field) => parsed.errors[line.id][field])!));
  }

  return (
    <>
      <form noValidate onSubmit={submit}>
        {draft.lines.map((line, index) => (
          <WorkloadLineFields
            key={line.id}
            line={line}
            position={index + 1}
            errors={errors[line.id] ?? {}}
            onChange={(changes) => change(line.id, changes)}
            onRemove={draft.lines.length > 1 ? () => remove(index) : undefined}
          />
        ))}

        {draft.lines.length < MAX_WORKLOAD_LINES ? (
          <button
            type="button"
            onClick={add}
            className="w-full cursor-pointer border border-ink px-6 py-4 font-semibold hover:bg-ledger sm:w-auto"
          >
            Add another workload
          </button>
        ) : (
          <p className="text-ink-soft">You’ve reached the limit of {MAX_WORKLOAD_LINES} workloads.</p>
        )}

        <div className="mt-10 border-t-2 border-ink pt-8">
          <p role="alert" className="font-medium text-alert not-empty:mb-5">
            {errorCount > 0 && `Fix ${errorCount === 1 ? "1 field" : `${errorCount} fields`} to see your savings.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <button
              type="submit"
              className="w-full cursor-pointer bg-ink px-6 py-4 text-lg font-semibold text-white hover:bg-ink/90 sm:w-auto"
            >
              Work out my savings
            </button>
            {!isEmpty && (
              <button
                type="button"
                onClick={startOver}
                className="cursor-pointer py-2 font-medium underline underline-offset-4 hover:decoration-2"
              >
                Start over
              </button>
            )}
          </div>
        </div>
      </form>
      {report && <ResultsSummary report={report} />}
    </>
  );
}
