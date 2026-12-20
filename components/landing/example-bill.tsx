import { calculateReport } from "@/lib/engine/calculate";
import type { Lever } from "@/lib/engine/types";
import { CATALOG } from "@/lib/pricing/catalog";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const LABELS: Record<Lever, string> = {
  downgrade: "Switch to a model that still fits the task",
  routing: "Send easy requests to a small model",
  batch: "Batch the work that can wait",
  caching: "Cache the part of the prompt that repeats",
};

/** The worked example from ARCHITECTURE.md, limited to Claude models so it is easy to follow. */
const [EXAMPLE] = calculateReport(
  {
    lines: [
      {
        modelId: "claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 3000,
        avgOutputTokens: 400,
        taskType: "chat",
        quality: "good_enough",
        repeatedPrefixShare: 0.6,
        delayTolerantShare: 0.25,
        alreadyCaching: false,
        alreadyBatching: false,
      },
    ],
  },
  { ...CATALOG, models: CATALOG.models.filter((model) => model.provider === "anthropic") },
).lines;

const TODAY = EXAMPLE.monthlyCostToday;

const percent = (amount: number) => `${(amount / TODAY) * 100}%`;

export function ExampleBill() {
  return (
    <figure>
      <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
        <span className="font-medium">Monthly bill today</span>
        <span className="display text-3xl tabular-nums sm:text-4xl">{usd.format(TODAY)}</span>
      </div>
      <ol>
        {EXAMPLE.steps.map((step, index) => (
          <li key={step.lever} className="border-b border-ledger-line py-3.5">
            <div className="flex items-baseline justify-between gap-4">
              <span>{LABELS[step.lever]}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                −{usd.format(step.saving)}
              </span>
            </div>
            <div aria-hidden="true" className="mt-2 flex h-4">
              <div className="bg-ink" style={{ width: percent(step.monthlyCostAfter) }} />
              <div
                className="bar-saved bg-marker"
                style={{ width: percent(step.saving), animationDelay: `${index * 250}ms` }}
              />
            </div>
          </li>
        ))}
      </ol>
      <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink pt-3">
        <span className="font-medium">What it could be</span>
        <span className="display bg-marker px-2 text-3xl tabular-nums sm:text-4xl">
          {usd.format(EXAMPLE.monthlyCostAfter)}
        </span>
      </div>
      <figcaption className="mt-4 max-w-prose text-sm text-ink-soft">
        An example using only Claude models: 200,000 chats a month on Opus 5.5, moved to Sonnet 5.5 with
        30% of requests on Haiku 5.5. Uses{" "}
        <a
          className="underline underline-offset-2"
          href="https://platform.claude.com/docs/en/about-claude/pricing"
        >
          Anthropic’s published prices
        </a>{" "}
        from 20 December 2026.
      </figcaption>
    </figure>
  );
}
