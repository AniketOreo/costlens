const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/**
 * Worked example from ARCHITECTURE.md, on prices checked 2026-12-20.
 * Replace with real engine output once the engine exists.
 */
const TODAY = 4000;
const STEPS = [
  { label: "Switch to a model that still fits the task", after: 2000 },
  { label: "Send easy requests to a small model", after: 1430 },
  { label: "Batch the work that can wait", after: 1251.25 },
  { label: "Cache the part of the prompt that repeats", after: 884.91 },
];

const percent = (amount: number) => `${(amount / TODAY) * 100}%`;

export function ExampleBill() {
  return (
    <figure>
      <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
        <span className="font-medium">Monthly bill today</span>
        <span className="display text-3xl tabular-nums sm:text-4xl">{usd.format(TODAY)}</span>
      </div>
      <ol>
        {STEPS.map((step, index) => {
          const before = index === 0 ? TODAY : STEPS[index - 1].after;
          return (
            <li key={step.label} className="border-b border-ledger-line py-3.5">
              <div className="flex items-baseline justify-between gap-4">
                <span>{step.label}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  −{usd.format(before - step.after)}
                </span>
              </div>
              <div aria-hidden="true" className="mt-2 flex h-4">
                <div className="bg-ink" style={{ width: percent(step.after) }} />
                <div
                  className="bar-saved bg-marker"
                  style={{ width: percent(before - step.after), animationDelay: `${index * 250}ms` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink pt-3">
        <span className="font-medium">What it could be</span>
        <span className="display bg-marker px-2 text-3xl tabular-nums sm:text-4xl">
          {usd.format(STEPS[STEPS.length - 1].after)}
        </span>
      </div>
      <figcaption className="mt-4 max-w-prose text-sm text-ink-soft">
        An example, not a recommendation: 200,000 chats a month on Claude Opus 5.5, moved to Sonnet 5.5
        with 30% of requests on Haiku 5.5. Uses{" "}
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
