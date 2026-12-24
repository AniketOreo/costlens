# CostLens

A free web app that shows engineers and founders how much they could save on their LLM API bill. Describe a workload, and it compares cheaper models, prompt caching, batch pricing and routing, with a source for every price. Built for Meterline, a fictional company, as a hiring assignment.

**Live site:** https://costlens-meterline.vercel.app
**Demo video:** https://youtu.be/vjuimfG0vXg (84 seconds)

All six required features are built. Email requests are stored but not sent yet, because sending needs a domain verified in Resend.

## Screenshots

![The landing page, with a working example of a $4,000 bill cut to $448](docs/screenshots/landing.png)

**Describe your setup in your own words.** The AI fills in the form, and says what it estimated and what is still missing.

![The description box, with a list of estimated and missing values](docs/screenshots/intake.png)

**See the result.** Today's bill, what it could be, and the saving over a year.

![Results: $4,000 a month today, $448 after the changes, $42,620 saved a year](docs/screenshots/results.png)

**Check where it comes from.** Each change is priced on what the last one left, so nothing is counted twice.

![A bar showing what each change saves, and the changes for one workload](docs/screenshots/breakdown.png)

**Share it.** Every report has a public page that never shows an email or company.

<img src="docs/screenshots/report-phone.png" alt="A shared report on a phone" width="300">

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

Five trade-offs. The full list, with what would change each one, is in [decisions.md](decisions.md).

1. **Savings are worked out one after another, not added up.** Caching a model you've just replaced saves nothing. In our worked example, adding each saving separately gives $5,038 on a $4,000 bill. The cost: the order decides how much credit each change gets, so a single change's figure is less meaningful than the total.
2. **Meterline's 20% discount is kept out of the headline.** Otherwise every efficient setup would look like it had savings, and nobody would trust the tool. The cost: a smaller headline number on a page meant to bring in leads.
3. **The AI only fills in the form.** Every price, sum and recommendation is ordinary code, so it gives the same answer twice and can be tested. The cost: advice is limited to rules we wrote, and it can't comment on someone's actual prompts.
4. **The intake runs on Google's free Gemini tier instead of a paid model.** It costs nothing and can't run up a bill. The cost: Google may use the text, so the page says so beside the box. It is switched off in the EEA, Switzerland and the UK, and it is sometimes slow.
5. **The cost engine runs in the browser and again on the server.** Results appear at once, and nobody can save a report with made-up savings. The cost: the engine's code and price list are sent to every visitor.

## More

[Architecture](ARCHITECTURE.md) · [Tests](TESTS.md) · [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md) · [Build log](BUILD_LOG.md)
