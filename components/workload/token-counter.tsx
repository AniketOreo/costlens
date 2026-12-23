import { useDeferredValue, useState } from "react";
import { formatCount } from "@/lib/format";
import { estimateTokens, roundEstimate } from "@/lib/workload/count-tokens";

const applyButton =
  "min-h-11 cursor-pointer border border-ink bg-white px-4 font-medium transition-colors hover:bg-ink hover:text-white active:bg-ink-soft";

/** For people who have a prompt but not its token count. The text never leaves this component. */
export function TokenCounter({
  id,
  onUse,
}: {
  id: string;
  onUse: (change: { avgInputTokens: string } | { avgOutputTokens: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  // A long paste shows at once, and is counted just after.
  const counted = useDeferredValue(text);
  const tokens = roundEstimate(estimateTokens(counted));

  return (
    <div className="mt-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="min-h-11 cursor-pointer font-medium underline underline-offset-4 hover:decoration-2"
      >
        {open ? "Close the token counter" : "Count tokens from a real prompt"}
      </button>
      <div id={id} hidden={!open} className="mt-2 border border-ink-soft p-4">
        <label htmlFor={`${id}-text`} className="block font-medium">
          Paste one full prompt or one response
        </label>
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">
          For a prompt, include the instructions, history and documents. It’s counted in your browser, and never sent
          or saved.
        </p>
        <textarea
          id={`${id}-text`}
          aria-describedby={`${id}-hint`}
          rows={5}
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="mt-3 block max-h-80 min-h-32 w-full resize-y border border-ink-soft bg-white p-3 text-base transition-colors hover:border-ink"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <output htmlFor={`${id}-text`} className="min-w-36 font-semibold tabular-nums">
            {tokens > 0 ? `About ${formatCount(tokens)} ${tokens === 1 ? "token" : "tokens"}` : "No text yet"}
          </output>
          {tokens > 0 && (
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => onUse({ avgInputTokens: formatCount(tokens) })} className={applyButton}>
                Use as input
              </button>
              <button type="button" onClick={() => onUse({ avgOutputTokens: formatCount(tokens) })} className={applyButton}>
                Use as output
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
