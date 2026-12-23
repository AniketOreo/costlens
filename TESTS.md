# Tests

Run the unit and database tests with `npm test`, and the browser tests with `npm run test:e2e`. None of them call a real LLM or need any keys.

| File | Covers |
|---|---|
| `tests/engine/workload.test.ts` | Workload input: accepts a complete line; rejects percentages, invalid request counts, unknown fields, and too few or too many lines |
| `tests/workload/draft.test.ts` | The form: reads "40k" and "2,00,000", refuses unclear numbers, names every field to fix, counts daily volumes as 30 days, and restores a saved draft or starts empty |
| `tests/workload/count-tokens.test.ts` | The token estimate stays close to real counts in four languages, and is rounded to what it can support |
| `tests/currency/convert.test.ts` | Dollars stay exact, other currencies go through the euro as the bank quotes them, and each is written its own way |
| `tests/engine/calculate.test.ts` | The cost engine: the hand-checked example, **no double counting**, quality limits, caching, batching, price changes by prompt length and time of day, totals, the top three options and the saving per lever, and Meterline's discount kept separate |
| `tests/engine/compare.test.ts` | The full comparison: every model once, cheapest first; the same bill as the recommendation for every model, task and quality; the reason each model does or doesn't fit; no price where the prompt is too long |
| `tests/results/explain.test.ts` | The sentence that explains each recommendation and the list of changes, for a switch, a split, discounts only and no change, and for every model, task and quality |
| `tests/results/glossary.test.ts` | Finding explained terms in a sentence: each once, in order, without changing the text |
| `tests/pricing/catalog.test.ts` | Every price has an official source and date, every recommended model has a public score, and `PRICING_SOURCES.md` and `MODEL_TIERS.md` match the code |
| `tests/intake/schema.test.ts` | LLM output: accepts a draft with gaps; rejects unsupported task types, numbers sent as text and missing fields. Also the description length limit |
| `tests/intake/clean.test.ts` | The second check on the AI's draft: unknown models, out-of-range numbers and values marked missing become blank, counts are rounded, empty lines are dropped, at most six are kept, and nothing usable is a failure |
| `tests/intake/to-form.test.ts` | Putting a draft in the form: values written as a visitor would type them, gaps left blank, and the list of estimated and missing fields |
| `tests/intake/extract.test.ts` | The Gemini call, with a fake `fetch`: one request, 2,000 tokens, the schema, a timeout and storage turned off; two retries when Google is busy and none after other errors; the cost of each call; replies that were cut off or don't match the schema; timeouts, a used-up free limit and API errors returned, never thrown |
| `tests/intake/handler.test.ts` | `POST /api/v1/intake` with a fake database: other sites refused, size and JSON checks, switched off without a key, database, secret or flag, both rate limits with a wait time, the day's cap stopping the call, the real cost booked on success, the worst case kept on a timeout, bad replies, and nothing sent to Google from the EEA, Switzerland or the UK |
| `tests/reports/handler.test.ts` | `POST /api/v1/reports` with a fake database: the server's own figures are stored, figures, names and emails sent along are refused, a repeated request returns the first report, a reused key with another workload is refused, limits, and outages that don't reveal their cause |
| `tests/leads/handler.test.ts` | `POST /api/v1/leads`: the same answer for a known and an unknown address, limits per visitor and per address, the hidden field for bots, a missing report, and no address or company in the logs |
| `tests/leads/send.test.ts` | Sending queued email: the figures and link, a failure kept for later without stopping the rest, the key that prevents duplicates, and wording that explains why the reader got it |
| `tests/api/cron.test.ts` | The daily job runs only for the holder of its secret, and never when no secret is set |
| `tests/database/migration.test.ts` | The real migration on in-process Postgres: rate limit, daily LLM spend cap, the app's own report row, **no column on reports that could hold a person or company**, lead saving, email queue and retries, and no access for browser roles |
| `tests/e2e/landing.spec.ts` | Landing page to calculator, the live example and carrying its numbers over, no sideways scrolling, accessibility, health check and security headers. Runs on desktop and mobile |
| `tests/e2e/sharing.spec.ts` | Saving with the endpoints mocked: one report behind the link, the email and the call; a wrong address pointed out; an efficient setup offered price alerts instead; a failed save that keeps the results and retries with the same key. For real: the example report, its preview image and `noindex`, a missing report as a 404, and the daily job refusing strangers. Runs on desktop and mobile |
| `tests/e2e/intake.spec.ts` | The describe box with the endpoint mocked: a description fills the form and the summary names what to check, nothing is calculated until asked, the text is kept when the AI is unavailable, and entries are never replaced without asking. Runs on desktop and mobile |
| `tests/e2e/calculator.spec.ts` | The form in a browser: the live bill, sliders and quick sizes, results with their reasons, top three options and lever chart, the full comparison sorted and filtered, counting a pasted prompt, daily volumes, an efficient setup told so honestly, term explanations opening and closing, no movement with reduced motion, errors and focus, adding, folding and removing workloads, both buttons in reach at four widths, other currencies, entries kept after a reload, and accessibility. Runs on desktop and mobile |

`npm run check:prices` isn't a test, because it needs the network. It compares our prices with two community lists.
