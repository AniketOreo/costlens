# Tests

Run the unit and database tests with `npm test`, and the browser tests with `npm run test:e2e`. None of them call a real LLM or need any keys.

| File | Covers |
|---|---|
| `tests/engine/workload.test.ts` | Workload input: accepts a complete line; rejects percentages, invalid request counts, unknown fields, and too few or too many lines |
| `tests/workload/draft.test.ts` | The form: reads "40k" and "2,00,000", refuses unclear numbers, names every field to fix, and restores a saved draft or starts empty |
| `tests/currency/convert.test.ts` | Dollars stay exact, other currencies go through the euro as the bank quotes them, and each is written its own way |
| `tests/engine/calculate.test.ts` | The cost engine: the hand-checked example, **no double counting**, quality limits, caching, batching, price changes by prompt length and time of day, totals, the top three options and the saving per lever, and Meterline's discount kept separate |
| `tests/results/explain.test.ts` | The sentence that explains each recommendation and the list of changes, for a switch, a split, discounts only and no change, and for every model, task and quality |
| `tests/results/glossary.test.ts` | Finding explained terms in a sentence: each once, in order, without changing the text |
| `tests/pricing/catalog.test.ts` | Every price has an official source and date, every recommended model has a public score, and `PRICING_SOURCES.md` and `MODEL_TIERS.md` match the code |
| `tests/intake/schema.test.ts` | LLM output: accepts a draft with gaps; rejects unsupported task types, numbers sent as text and missing fields. Also the description length limit |
| `tests/database/migration.test.ts` | The real migration on in-process Postgres: rate limit, daily LLM spend cap, lead saving, email queue, and no access for browser roles |
| `tests/e2e/landing.spec.ts` | Landing page to calculator, the live example and carrying its numbers over, no sideways scrolling, accessibility, health check and security headers. Runs on desktop and mobile |
| `tests/e2e/calculator.spec.ts` | The form in a browser: the live bill, sliders and quick sizes, results with their reasons, top three options and lever chart, an efficient setup told so honestly, term explanations opening and closing, no movement with reduced motion, errors and focus, adding, folding and removing workloads, both buttons in reach at four widths, other currencies, entries kept after a reload, and accessibility. Runs on desktop and mobile |

`npm run check:prices` isn't a test, because it needs the network. It compares our prices with two community lists.
