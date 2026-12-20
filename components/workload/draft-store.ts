import { useSyncExternalStore } from "react";
import type { WorkloadLine } from "@/lib/contracts";
import { draftFromLine, EMPTY_DRAFT, isEmptyDraft, readDraft, type Draft } from "@/lib/workload/draft";

const KEY = "costlens.workload";

let current: Draft | undefined;
const listeners = new Set<() => void>();

function load(): Draft {
  try {
    return readDraft(localStorage.getItem(KEY));
  } catch {
    return EMPTY_DRAFT; // Storage is blocked. The form still works, it just isn't saved.
  }
}

export function saveDraft(draft: Draft) {
  current = draft;
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Blocked or full, as above.
  }
  listeners.forEach((notify) => notify());
}

/** Puts a ready-made line in the form. Asks before replacing entries, and returns false if the visitor says no. */
export function offerLine(line: WorkloadLine): boolean {
  current ??= load();
  const next: Draft = { lines: [draftFromLine(1, line)] };
  const safe = isEmptyDraft(current) || JSON.stringify(current) === JSON.stringify(next);
  if (!safe && !window.confirm("Replace what you’ve entered in the calculator with this example?")) return false;
  saveDraft(next);
  return true;
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

/** The draft saved in this browser. The server renders an empty form. */
export const useDraft = () =>
  useSyncExternalStore(
    subscribe,
    () => (current ??= load()),
    () => EMPTY_DRAFT,
  );
