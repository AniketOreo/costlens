/**
 * Words on the results page that a founder may not know, explained in terms of their bill.
 * `match` finds the word in generated sentences. Only its first use in a block is underlined.
 */
export type TermKey =
  | "tokens"
  | "tier"
  | "qualityBar"
  | "routing"
  | "batch"
  | "caching"
  | "finalBill"
  | "gateway"
  | "benchmark";

export const GLOSSARY: Record<TermKey, { title: string; text: string; match: RegExp }> = {
  tokens: {
    title: "Tokens",
    text: "What providers bill by. A token is about three quarters of a word. You pay for every token the model reads and, at a higher price, every token it writes.",
    match: /\b(?:per million )?tokens\b/i,
  },
  tier: {
    title: "Quality tier",
    text: "Our grouping of models by public benchmark score for this kind of task: 1 is frontier, 2 is strong, 3 is capable for simple work. A model is only suggested if its tier meets your quality bar.",
    match: /\b(?:rated (?:frontier|strong|capable for simple work)|a tier higher|quality tier)\b/i,
  },
  qualityBar: {
    title: "Your quality bar",
    text: "The option you picked for this workload: must stay frontier, good enough is fine, or cheapest that works. We never suggest a model below it.",
    match: /\bquality bar\b/i,
  },
  routing: {
    title: "Sending easy requests to a small model",
    text: "Also called routing. Simple requests, like a greeting or a yes-or-no question, go to a small, cheap model and the rest stay on the main one. We assume 30% are easy, or 15% for code and agents.",
    match: /\b(?:the )?easiest \d+% of requests\b|\beasy requests\b/i,
  },
  batch: {
    title: "Batch",
    text: "Requests that can wait up to 24 hours are sent to the provider’s batch service, which charges about half price. Good for nightly jobs, not for a user waiting on a reply.",
    match: /\bbatch(?:ing)?\b/i,
  },
  caching: {
    title: "Prompt caching",
    text: "The provider keeps the part of your prompt that repeats, such as instructions, so reading it again costs a fraction of the normal price. Saving it costs a little extra, so it only pays off when requests keep arriving.",
    match: /\b(?:cache|caching)\b/i,
  },
  finalBill: {
    title: "Bill after changes",
    text: "What this model would cost a month once every change it allows is counted, not its list price. A dearer model can win if its discounts are better.",
    match: /\b(?:monthly )?bill after changes\b|\blowest bill\b/i,
  },
  gateway: {
    title: "Gateway",
    text: "A service your app calls instead of the provider. It picks the model for each request, so you get the savings without changing your code for each model.",
    match: /\bgateway\b/i,
  },
  benchmark: {
    title: "Benchmark score",
    text: "A public test that scores models on the same set of tasks. It shows how models compare in general, not how they do on your prompts.",
    match: /\bbenchmark scores?\b/i,
  },
};

export type Piece = string | { key: TermKey; text: string };

/** Splits a sentence into plain text and terms, marking each term the first time it appears. */
export function findTerms(text: string, keys: TermKey[] = Object.keys(GLOSSARY) as TermKey[]): Piece[] {
  const hits = keys
    .flatMap((key) => {
      const found = GLOSSARY[key].match.exec(text);
      return found ? [{ key, start: found.index, end: found.index + found[0].length }] : [];
    })
    .sort((a, b) => a.start - b.start)
    .filter((hit, index, all) => index === 0 || hit.start >= all[index - 1].end);

  const pieces: Piece[] = [];
  let at = 0;
  for (const hit of hits) {
    if (hit.start > at) pieces.push(text.slice(at, hit.start));
    pieces.push({ key: hit.key, text: text.slice(hit.start, hit.end) });
    at = hit.end;
  }
  if (at < text.length) pieces.push(text.slice(at));
  return pieces;
}
