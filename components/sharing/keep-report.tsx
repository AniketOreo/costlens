"use client";

import { useState } from "react";
import type { SavedReport, Workload } from "@/lib/contracts";
import { LeadForm } from "./lead-form";
import { RequestError, saveReport } from "./requests";
import { CopyLink, LinkPreview } from "./share-link";

type State = { kind: "idle" | "busy" } | { kind: "failed"; message: string } | { kind: "saved"; report: SavedReport };

const secondary =
  "min-h-12 w-full cursor-pointer border border-ink px-5 font-semibold transition-colors hover:bg-ledger-line/60 active:bg-ledger-line aria-expanded:bg-ledger-line sm:w-auto";

/** Two ways to come back to a result: a public link, or an email. Nothing is saved until one is chosen. */
export function KeepReport({ workload, efficient }: { workload: Workload; efficient: boolean }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [emailing, setEmailing] = useState(false);
  const busy = state.kind === "busy";

  async function share() {
    if (busy) return;
    setState({ kind: "busy" });
    try {
      setState({ kind: "saved", report: await saveReport(workload) });
    } catch (error) {
      if (!(error instanceof RequestError)) throw error;
      setState({ kind: "failed", message: error.message });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
          {state.kind === "saved" ? (
            <CopyLink url={state.report.url} autoFocus />
          ) : (
            <button
              type="button"
              onClick={share}
              aria-disabled={busy}
              className="min-h-12 w-full cursor-pointer bg-ink px-5 font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft aria-disabled:cursor-wait aria-disabled:bg-ink-soft sm:w-auto"
            >
              {busy ? "Making your link…" : "Get a link to share"}
            </button>
          )}
          <button type="button" aria-expanded={emailing} onClick={() => setEmailing(!emailing)} className={secondary}>
            {efficient ? "Tell me if prices change" : "Email it to me"}
          </button>
        </div>
        <p role="status" className="font-medium text-alert not-empty:mt-3">
          {state.kind === "failed" && state.message}
        </p>
        <p className="mt-3 max-w-prose text-sm text-ink-soft">
          Either one saves this report at its own link. Anyone who has the link can see the models, usage and costs, but never
          an email address.
        </p>
        {emailing && (
          <div className="mt-5 max-w-xl">
            <LeadForm
              intent={efficient ? "price_alert" : "save"}
              getPublicId={async () => (await saveReport(workload)).publicId}
              button={efficient ? "Tell me" : "Send it"}
              done={(email) =>
                efficient
                  ? `We’ll write to ${email} if a price change makes a cheaper option worth it.`
                  : `Your report is on its way to ${email}. If it isn’t there in a few minutes, check your spam folder.`
              }
              askDetails={!efficient}
              autoFocus
            />
          </div>
        )}
      </div>
      {state.kind === "saved" && <LinkPreview publicId={state.report.publicId} />}
    </div>
  );
}
