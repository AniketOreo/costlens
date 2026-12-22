"use client";

import { useId, useState, type SubmitEvent } from "react";
import type { LeadIntent, LeadRequest } from "@/lib/contracts";
import { RequestError, sendLead } from "./requests";

const field = "min-h-12 w-full border border-ink-soft bg-white px-3 text-base transition-colors hover:border-ink aria-invalid:border-alert aria-invalid:outline aria-invalid:outline-alert";

type SpendBand = NonNullable<LeadRequest["spendBand"]>;

const SPEND_LABELS: Record<SpendBand, string> = {
  under_100: "Under $100",
  "100_1k": "$100 to $1,000",
  "1k_10k": "$1,000 to $10,000",
  "10k_50k": "$10,000 to $50,000",
  over_50k: "Over $50,000",
};

const BAD_EMAIL = "Enter an email address like name@company.com.";

type State = { kind: "idle" | "busy" } | { kind: "failed"; message: string; aboutEmail: boolean } | { kind: "done"; email: string };

/** One email address, and optional details about the company where they help. `getPublicId` saves the report first if it has to. */
export function LeadForm({
  intent,
  getPublicId,
  button,
  done,
  askDetails = false,
  autoFocus = false,
}: {
  intent: LeadIntent;
  getPublicId: () => Promise<string>;
  button: string;
  done: (email: string) => string;
  askDetails?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "busy";
  const badEmail = state.kind === "failed" && state.aboutEmail;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const text = (name: string) => String(values.get(name) ?? "").trim() || undefined;
    const email = text("email");
    const input = form.elements.namedItem("email") as HTMLInputElement;
    // The browser's own check, so the page doesn't load a validator. The server checks again.
    if (!email || !input.validity.valid) {
      setState({ kind: "failed", message: BAD_EMAIL, aboutEmail: true });
      input.focus();
      return;
    }
    setState({ kind: "busy" });
    try {
      await sendLead({
        publicId: await getPublicId(),
        email,
        intent,
        company: text("company"),
        role: text("role"),
        spendBand: text("spendBand") as SpendBand | undefined,
        website: text("website"),
      });
      setState({ kind: "done", email });
    } catch (error) {
      if (!(error instanceof RequestError)) throw error;
      setState({ kind: "failed", message: error.message, aboutEmail: error.aboutEmail });
    }
  }

  return (
    <div>
      {state.kind !== "done" && (
        <form noValidate onSubmit={submit}>
          <label htmlFor={`${id}-email`} className="mb-1.5 block font-medium">
            Email address
          </label>
          <div className={askDetails ? "" : "flex flex-col gap-3 sm:flex-row"}>
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              autoFocus={autoFocus}
              maxLength={254}
              aria-invalid={badEmail}
              aria-describedby={badEmail ? `${id}-message` : undefined}
              className={field}
            />
            {!askDetails && <SubmitButton busy={busy}>{button}</SubmitButton>}
          </div>
          {askDetails && (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <OptionalField id={`${id}-company`} name="company" label="Company" autoComplete="organization" maxLength={120} />
                <OptionalField id={`${id}-role`} name="role" label="Your role" autoComplete="organization-title" maxLength={80} />
                <div className="sm:col-span-2">
                  <OptionalLabel htmlFor={`${id}-spend`}>Total LLM spend a month</OptionalLabel>
                  <select id={`${id}-spend`} name="spendBand" defaultValue="" className={`${field} select pr-10`}>
                    <option value="">Prefer not to say</option>
                    {Object.entries(SPEND_LABELS).map(([band, label]) => (
                      <option key={band} value={band}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-5">
                <SubmitButton busy={busy}>{button}</SubmitButton>
              </div>
            </>
          )}
          {/* A trap for bots. People and screen readers never reach it. */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor={`${id}-website`}>Leave this empty</label>
            <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
          </div>
        </form>
      )}
      <p
        id={`${id}-message`}
        role="status"
        className={state.kind === "done" ? "max-w-prose text-lg font-medium" : "font-medium text-alert not-empty:mt-3"}
      >
        {state.kind === "failed" && state.message}
        {state.kind === "done" && done(state.email)}
      </p>
    </div>
  );
}

function SubmitButton({ busy, children }: { busy: boolean; children: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="min-h-12 w-full shrink-0 cursor-pointer bg-ink px-6 font-semibold text-white transition-colors hover:bg-ink/90 active:bg-ink-soft disabled:cursor-wait disabled:bg-ink-soft sm:w-auto"
    >
      {busy ? "Sending…" : children}
    </button>
  );
}

function OptionalLabel({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block font-medium">
      {children} <span className="font-normal text-ink-soft">(optional)</span>
    </label>
  );
}

function OptionalField({ id, label, ...input }: { id: string; label: string; name: string; autoComplete: string; maxLength: number }) {
  return (
    <div>
      <OptionalLabel htmlFor={id}>{label}</OptionalLabel>
      <input id={id} {...input} className={field} />
    </div>
  );
}
