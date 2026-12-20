import { formatCount } from "@/lib/format";
import { parseAmount, parseShare, type LineDraft } from "@/lib/workload/draft";

/** Shows what one request is made of, because the repeated share is the hardest field to picture. */
export function RequestBar({ line }: { line: LineDraft }) {
  const input = parseAmount(line.avgInputTokens);
  const output = parseAmount(line.avgOutputTokens);
  const share = parseShare(line.repeatedPrefixShare);
  if (!(input > 0 && output > 0 && share >= 0 && share <= 1)) return null;

  const repeated = Math.round(input * share);
  const parts = [
    { name: "repeated prompt", tokens: repeated, colour: "bg-marker" },
    { name: "new prompt", tokens: input - repeated, colour: "bg-ink" },
    { name: "response", tokens: output, colour: "bg-ledger-line" },
  ];

  return (
    <figure className="mt-6">
      <figcaption className="font-medium">One request, in tokens</figcaption>
      <div aria-hidden="true" className="mt-2 flex h-5">
        {parts.map((part) => (
          <div
            key={part.name}
            className={`${part.colour} transition-[flex-grow] duration-200 ease-out motion-reduce:transition-none`}
            style={{ flexGrow: part.tokens, flexBasis: 0 }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {parts.map((part) => (
          <li key={part.name} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 ${part.colour}`} />
            <span className="tabular-nums">{formatCount(part.tokens)}</span> {part.name}
          </li>
        ))}
      </ul>
    </figure>
  );
}
