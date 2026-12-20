# Tests

Run the unit and database tests with `npm test`, and the browser tests with `npm run test:e2e`. None of them call a real LLM or need any keys.

| File | Covers |
|---|---|
| `tests/engine/workload.test.ts` | Workload input: accepts a complete line; rejects percentages, invalid request counts, unknown fields, and too few or too many lines |
| `tests/engine/calculate.test.ts` | The cost engine: the hand-checked example, **no double counting**, quality limits, caching, batching, price changes by prompt length and time of day, totals, and Meterline's discount kept separate |
| `tests/pricing/catalog.test.ts` | Every price has an official source and date, every recommended model has a public score, and `PRICING_SOURCES.md` and `MODEL_TIERS.md` match the code |
| `tests/intake/schema.test.ts` | LLM output: accepts a draft with gaps; rejects unsupported task types, numbers sent as text and missing fields. Also the description length limit |
| `tests/database/migration.test.ts` | The real migration on in-process Postgres: rate limit, daily LLM spend cap, lead saving, email queue, and no access for browser roles |
| `tests/e2e/landing.spec.ts` | Landing page to calculator, no sideways scrolling, accessibility, health check and security headers. Runs on desktop and mobile |

`npm run check:prices` isn't a test, because it needs the network. It compares our prices with two community lists.
