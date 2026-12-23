"use client";

import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Results, RESULTS_HEADING_ID } from "@/components/results/results";
import { MAX_WORKLOAD_LINES, type WorkloadLine } from "@/lib/contracts";
import { calculateReport } from "@/lib/engine/calculate";
import { CATALOG } from "@/lib/pricing/catalog";
import {
  EMPTY_DRAFT,
  emptyLine,
  isEmptyDraft,
  parseLine,
  type Draft,
  type LineDraft,
} from "@/lib/workload/draft";
import { EXAMPLE_LINE } from "@/lib/workload/example";
import { DescribeBox } from "./describe-box";
import { offerLine, saveDraft, useDraft } from "./draft-store";
import { RunningBill } from "./running-bill";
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

/** `intake` shows the plain-English box. It is off until the AI has a key and a spending cap. */
export function WorkloadForm({ intake = false }: { intake?: boolean }) {
  const draft = useDraft();
  const [checked, setChecked] = useState(false);
  const [foldedIds, setFoldedIds] = useState<number[]>([]);

  const lines = draft.lines.map((line, index) => {
    const parsed = parseLine(line, CATALOG.models);
    return { id: line.id, position: index + 1, workload: parsed.ok ? parsed.line : null, errors: parsed.ok ? {} : parsed.errors };
  });
  const finished = lines.flatMap(({ id, workload }) => (workload ? [{ id, workload }] : []));
  const report = finished.length > 0 ? calculateReport({ lines: finished.map((line) => line.workload) }, CATALOG) : null;
  const waiting = lines.flatMap(({ position, workload, errors }) =>
    workload ? [] : [{ position, missing: Object.keys(errors).length }],
  );
  const errorCount = waiting.reduce((total, line) => total + line.missing, 0);
  const isEmpty = isEmptyDraft(draft);

  /** Renders first, so the thing to focus exists. */
  function update(next: Draft, focusId?: string) {
    flushSync(() => saveDraft(next));
    if (focusId) focus(focusId);
  }

  function change(id: number, changes: Partial<LineDraft>) {
    update({ lines: draft.lines.map((line) => (line.id === id ? { ...line, ...changes } : line)) });
  }

  function add() {
    const id = Math.max(...draft.lines.map((line) => line.id)) + 1;
    setChecked(false);
    setFoldedIds(finished.map((line) => line.id));
    update({ lines: [...draft.lines, emptyLine(id)] }, headingId(id));
  }

  function remove(index: number) {
    const left = draft.lines.toSpliced(index, 1);
    update({ lines: left }, headingId(left[Math.max(index - 1, 0)].id));
  }

  function fillExample() {
    if (!offerLine(EXAMPLE_LINE)) return;
    setChecked(false);
    setFoldedIds([]);
  }

  /** Returns false if the visitor chose to keep what they had. */
  function fillFromDescription(next: Draft) {
    if (!isEmpty && !window.confirm("Replace what you’ve entered with the workloads from your description?")) {
      return false;
    }
    setChecked(false);
    setFoldedIds([]);
    update(next);
    return true;
  }

  function toggleFold(id: number) {
    setFoldedIds(foldedIds.includes(id) ? foldedIds.filter((folded) => folded !== id) : [...foldedIds, id]);
  }

  function startOver() {
    if (!window.confirm("Clear everything you’ve entered?")) return;
    setChecked(false);
    update(EMPTY_DRAFT, headingId(1));
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstWrong = lines.find((line) => !line.workload);
    flushSync(() => {
      setChecked(true);
      // Errors wait for the first attempt, then clear as each field is fixed.
      setFoldedIds(foldedIds.filter((id) => finished.some((line) => line.id === id)));
    });
    focus(
      firstWrong
        ? fieldId(firstWrong.id, FIELD_ORDER.find((field) => field in firstWrong.errors)!)
        : RESULTS_HEADING_ID,
    );
    // Focus alone doesn't scroll when the heading is already peeking in at the bottom of the screen.
    if (!firstWrong) document.getElementById(RESULTS_HEADING_ID)?.scrollIntoView();
  }

  return (
    <>
      <div className="lg:grid lg:grid-cols-[1fr_20rem] lg:gap-12">
        <div className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p>Not sure where to start? Try a support chat on Claude Opus 5.5.</p>
            <button
              type="button"
              onClick={fillExample}
              className="min-h-11 cursor-pointer border border-ink px-4 font-medium transition-colors hover:bg-ledger active:bg-ledger-line"
            >
              Fill in an example
            </button>
          </div>
          {intake && <DescribeBox onFill={fillFromDescription} />}
          <form noValidate onSubmit={submit} className="@container">
            {draft.lines.map((line, index) => (
              <WorkloadLineFields
                key={line.id}
                line={line}
                position={index + 1}
                errors={checked ? lines[index].errors : {}}
                result={report?.lines[finished.findIndex(({ id }) => id === line.id)]}
                folded={draft.lines.length > 1 && foldedIds.includes(line.id)}
                onFold={draft.lines.length > 1 ? () => toggleFold(line.id) : undefined}
                onChange={(changes) => change(line.id, changes)}
                onRemove={draft.lines.length > 1 ? () => remove(index) : undefined}
              />
            ))}

            {draft.lines.length < MAX_WORKLOAD_LINES ? (
              <button
                type="button"
                onClick={add}
                className="w-full cursor-pointer border border-ink px-6 py-4 font-semibold transition-colors hover:bg-ledger active:bg-ledger-line sm:w-auto"
              >
                Add another workload
              </button>
            ) : (
              <p className="text-ink-soft">You’ve reached the limit of {MAX_WORKLOAD_LINES} workloads.</p>
            )}

            <div className="mt-10 border-t-2 border-ink pt-8">
              <p role="alert" className="font-medium text-alert not-empty:mb-5">
                {checked && errorCount > 0 && `Fix ${errorCount === 1 ? "1 field" : `${errorCount} fields`} to see your savings.`}
              </p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <button
                  type="submit"
                  className="w-full cursor-pointer bg-ink px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft sm:w-auto"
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
        </div>
        <aside
          aria-label="Your bill so far"
          className="pinned-bill sticky bottom-0 -mx-5 mt-10 border-t-2 border-ink bg-ledger px-5 py-3 sm:-mx-8 sm:px-8 lg:top-8 lg:bottom-auto lg:mx-0 lg:mt-0 lg:max-h-[calc(100dvh-4rem)] lg:self-start lg:overflow-y-auto lg:px-5 lg:py-5"
        >
          <RunningBill report={report} waiting={waiting} />
        </aside>
      </div>
      {checked && report && waiting.length === 0 && <Results report={report} catalog={CATALOG} />}
    </>
  );
}
