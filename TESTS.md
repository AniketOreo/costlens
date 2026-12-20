# Tests

Run the unit and database tests with `npm test`, and the browser tests with `npm run test:e2e`. None of them call a real LLM or need any keys.

| File | Covers |
|---|---|
| `tests/engine/workload.test.ts` | Workload input: accepts a complete line; rejects percentages, invalid request counts, unknown fields, and too few or too many lines |
| `tests/intake/schema.test.ts` | LLM output: accepts a draft with gaps; rejects unsupported task types, numbers sent as text and missing fields. Also the description length limit |
| `tests/database/migration.test.ts` | The real migration on in-process Postgres: rate limit, daily LLM spend cap, lead saving, email queue, and no access for browser roles |
| `tests/e2e/landing.spec.ts` | Landing page to calculator, no sideways scrolling, accessibility, health check and security headers. Runs on desktop and mobile |

**Still to write:** the cost engine tests, including the one proving savings aren't counted twice.
