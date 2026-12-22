# CostLens

A free web app that shows engineers and founders how much they could save on their LLM API bill. Describe a workload, and it compares cheaper models, prompt caching, batch pricing and routing, with a source for every price. Built for Meterline, a fictional company, as a hiring assignment.

> **Status, 22 December 2026:** all six features are built and tested: workload form, plain-English intake, cost engine, results, saved public reports with a preview image, and the email and call forms. Intake, saving and email start working once their keys are set. Going live is next.

**Live site:** TODO
**Demo video:** TODO

## Screenshots

TODO: at least three, once the main pages exist.

## Quick start

Needs Node 22.13 or later. Node 24 is used in CI.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The calculator and [the example report](http://localhost:3000/report/example) work without any keys.

| Command | Does |
|---|---|
| `npm run lint` | Lint, including the architecture boundaries |
| `npm run typecheck` | Type-check |
| `npm test` | Unit and database tests |
| `npm run check:prices` | Compare our prices with two community lists |
| `npm run update:rates` | Refresh the exchange rates from the European Central Bank |
| `npm run test:e2e` | Browser and accessibility tests on a production build |

## Environment variables

Names and defaults are in [.env.example](.env.example). What each one does is in [docs/delivery.md](docs/delivery.md#environment-variables).

## Deploy

1. **Database.** Create a Supabase project, then run [the migration](supabase/migrations/20261220000000_init.sql) once in its SQL Editor.
2. **Site.** Import the repository into Vercel. Set `NEXT_PUBLIC_SITE_URL` to the site's address, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and two different random strings for `IP_HASH_SECRET` and `CRON_SECRET`. Deploy.
3. **Check.** `/api/health` should answer `{"ok":true,"database":"up"}`.
4. **Intake.** Create a free key in [Google AI Studio](https://aistudio.google.com/api-keys), add it as `GEMINI_API_KEY` with `INTAKE_ENABLED=true`, then redeploy. The free tier may not serve visitors in the EEA, Switzerland or the UK, so they get the manual form.
5. **Email.** Verify a domain in Resend, add `RESEND_API_KEY` and `EMAIL_FROM`, then redeploy. Email requested before this waits in the database, and the daily job sends it.

`vercel.json` schedules the daily job. Releases, rollback and stopping all AI spending are in [docs/delivery.md](docs/delivery.md#deployment).

## Decisions

TODO: five trade-offs, in my own words. Candidates are marked ★ in [decisions.md](decisions.md).

## More

[Architecture](ARCHITECTURE.md) · [Tests](TESTS.md) · [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md) · [Build log](BUILD_LOG.md)
