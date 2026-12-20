import { useSyncExternalStore } from "react";
import { EMPTY_DRAFT, readDraft, type Draft } from "@/lib/workload/draft";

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
