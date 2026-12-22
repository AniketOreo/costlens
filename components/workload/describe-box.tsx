"use client";

import { useState, type SubmitEvent } from "react";
import type { IntakeField } from "@/lib/intake/clean";
import { IntakeDraft, MAX_DESCRIPTION_LENGTH } from "@/lib/intake/schema";
import { draftFromIntake, type FilledLine } from "@/lib/intake/to-form";
import type { Draft } from "@/lib/workload/draft";

/** The same words as the form's labels, so the visitor can find each one. */
const FIELD_NAMES: Record<IntakeField, string> = {
  modelId: "model",
  taskType: "task",
  quality: "quality",
  requestsPerMonth: "requests a month",
  avgInputTokens: "input tokens",
  avgOutputTokens: "output tokens",
  repeatedPrefixShare: "input that repeats",
  delayTolerantShare: "requests that can wait",
};

/** Blank shares count as 0, so only these have to be filled in. */
const REQUIRED: IntakeField[] = ["modelId", "taskType", "quality", "requestsPerMonth", "avgInputTokens", "avgOutputTokens"];

const MIN_LENGTH = 10;
const OFFLINE = "We couldn’t reach the server. Fill in the form below instead. Your text is kept.";

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "filled"; filled: FilledLine[] }
  | { kind: "failed"; message: string };

const list = (fields: IntakeField[]) => fields.map((field) => FIELD_NAMES[field]).join(", ");

function Summary({ filled }: { filled: FilledLine[] }) {
  const count = filled.length === 1 ? "1 workload" : `${filled.length} workloads`;
  return (
    <>
      <p className="font-medium">Filled in {count}. Check each value before you work out your savings.</p>
      <ul className="mt-2 space-y-1">
        {filled.map((line, index) => {
          const needed = line.missing.filter(
            (field) => REQUIRED.includes(field) && !(field === "modelId" && line.modelMention),
          );
          const notes = [
            line.modelMention && `you said “${line.modelMention}”, so choose the closest model`,
            line.inferred.length > 0 && `estimated ${list(line.inferred)}`,
            needed.length > 0 && `still needed: ${list(needed)}`,
          ].filter((note) => typeof note === "string");
          return (
            <li key={index}>
              Workload {index + 1}: {notes.length > 0 ? notes.join("; ") : "everything came from your description"}.
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * Plain English in, a draft in the form out. Nothing is calculated here: the
 * visitor reviews the filled-in form first (ARCHITECTURE.md, data flow).
 */
export function DescribeBox({ onFill }: { onFill: (draft: Draft) => boolean }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "busy";
  const length = text.trim().length;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (length < MIN_LENGTH) {
      setState({ kind: "failed", message: "Write at least a sentence about how you use LLMs." });
      return;
    }
    setState({ kind: "busy" });
    try {
      const response = await fetch("/api/v1/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text.trim() }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
        setState({ kind: "failed", message: typeof message === "string" ? message : OFFLINE });
        return;
      }
      const parsed = IntakeDraft.safeParse((body as { draft?: unknown } | null)?.draft);
      if (!parsed.success || parsed.data.lines.length === 0) {
        setState({ kind: "failed", message: OFFLINE });
        return;
      }
      const { draft, filled } = draftFromIntake(parsed.data);
      setState(onFill(draft) ? { kind: "filled", filled } : { kind: "idle" });
    } catch {
      setState({ kind: "failed", message: OFFLINE });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mb-12 border-2 border-ink bg-paper p-5 sm:p-6">
      <label htmlFor="describe" className="block text-lg font-semibold">
        Describe your setup
      </label>
      <p id="describe-hint" className="mt-1 text-ink-soft">
        Google Gemini reads it and fills in the form for you to check. Google may use the text to improve its products,
        and its reviewers may read it, so leave out names, customer data and anything confidential.
      </p>
      <textarea
        id="describe"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_DESCRIPTION_LENGTH}
        rows={4}
        aria-describedby="describe-hint describe-count"
        placeholder="About 50,000 support chats a month on GPT-5.5. Each sends our 1,500-word help guide plus the question."
        className="mt-3 w-full border border-ink-soft bg-white px-3 py-3 text-base transition-colors hover:border-ink"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 w-full cursor-pointer bg-ink px-5 font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft disabled:cursor-wait disabled:bg-ink-soft sm:w-auto"
        >
          {busy ? "Reading your description…" : "Fill in the form"}
        </button>
        <p id="describe-count" className="text-sm text-ink-soft">
          {text.length.toLocaleString("en-US")} of {MAX_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters
        </p>
      </div>
      <div role="status" className="not-empty:mt-4">
        {state.kind === "filled" && <Summary filled={state.filled} />}
        {state.kind === "failed" && <p className="font-medium text-alert">{state.message}</p>}
      </div>
    </form>
  );
}
