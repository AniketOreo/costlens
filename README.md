# CostLens

A free web app that shows engineers and founders how much they could save on their LLM API bill. Describe a workload, and it compares cheaper models, prompt caching, batch pricing and routing, with a source for every price. Built for Meterline, a fictional company, as a hiring assignment.

> **Status, 21 December 2026:** landing page, price catalog, cost engine, workload form, results page and the plain-English intake (built and tested, switched off until the Anthropic key and database are set). Saving reports and sharing are next.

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

Open http://localhost:3000. The app currently runs without any keys.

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

TODO: steps, once the first deployment is live. The plan is in [docs/delivery.md](docs/delivery.md#deployment).

## Decisions

TODO: five trade-offs, in my own words. Candidates are marked ★ in [decisions.md](decisions.md).

## More

[Architecture](ARCHITECTURE.md) · [Tests](TESTS.md) · [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md) · [Build log](BUILD_LOG.md)
