# Plan audit

Compares `CostLens-Five-Day-Assignment-Plan.pdf` with `Web Dev Assignment 2026 Credex.pdf`. Checked 2026-12-20. Where they disagree, the assignment wins.

**Verdict: the plan does not fully comply.** It covers the product, the engine and the required files well. It fails on one mandatory feature (abuse protection), its calendar no longer meets the git rule, and it misses one dependency that blocks email. The stack is sound once the additions below are made.

## Must fix

| # | Gap | Assignment says | Plan says | Fix |
|---|---|---|---|---|
| 1 | **Abuse protection is left out** | MVP feature 5: per-IP rate limits on the lead form and LLM endpoint, maximum input length, hard daily spend cap, documented choices and what happens at the cap. Also a constraint: a visitor must not be able to cost more than $5/day | "Arrange qualified assistance"; the master prompt tells Claude to leave it alone | Built on Dec 22 with the intake endpoint. Designed in [ARCHITECTURE.md](../ARCHITECTURE.md#security) and the [migration](../supabase/migrations/20261220000000_init.sql). Delete that line from the master prompt |
| 2 | **Calendar fails the git rule** | Commits on 5+ distinct days, 6 build-log entries | Dec 19 to 23, submit on Dec 23 | No project existed on Dec 20, so stopping on Dec 23 gives only 4 commit days. Commit every day from Dec 20 to the Dec 24 deadline, which gives exactly 5 ([schedule](delivery.md#schedule)) |
| 3 | **Email cannot reach visitors** | A transactional email with the report link | "Resend", with no mention of a domain | Resend's test sender only delivers to your own address. A verified domain is required. Get one today, because DNS can take hours |
| 4 | **The name is taken** | "Naming it is part of the test" | CostLens | `costlens` is an existing npm package for tracking LLM API costs (last release June 2026). **Kept anyway:** see D38 in [decisions.md](../decisions.md) |

## Should fix

| # | Gap | Fix |
|---|---|---|
| 5 | CI, deployment and Lighthouse wait until Days 4 and 5 | CI and a live URL on Dec 20, Lighthouse from Dec 22 |
| 6 | The 20% Meterline discount is mixed into total savings | An already-efficient $1,000/month setup would show "$200 saved" and never get the honest "you're fine" message. Thresholds and headline exclude it; it is shown separately |
| 7 | Routing sends the rest "at the original rate" | After a downgrade, the rest must be priced on the newly chosen model, or savings are counted twice |
| 8 | Caching savings assume the user isn't caching already | Some providers cache automatically, so the bill may already include it. Ask per line: already caching? already batching? |
| 9 | Every repeated prefix is treated as a saving | Cache writes cost extra. At Anthropic's rates, below roughly 2,000 requests a month caching *costs* money under our traffic model. The engine must skip it there |
| 10 | Only current models are in scope | The brief's own example is a user on "GPT-4-class models". Older models need to be selectable as *current* but never recommended |
| 11 | "No secrets in the repo or client bundle" and "no private or closed-source libraries" are missing from the checklist | Added to CI and the final checklist |
| 12 | Assumptions must be written in `BUILD_LOG.md` | Not mentioned. Add an assumption line to each day |
| 13 | `PRICING_SOURCES.md` has a fixed line format | Not shown in the plan. Generate the file from the catalog so it cannot drift |
| 14 | Results between $50 and $1,000 have no defined behaviour (in either document) | Normal results, with a small Meterline link |
| 15 | The plan rewrites the brief's intake example ("tags 200k tickets" became "summarize") | Tagging is classification. Use the brief's exact wording as a test |

## Tech stack

| Plan's choice | Verdict | Note |
|---|---|---|
| Next.js + TypeScript | Keep | Next 16.5. **Pin TypeScript 6.0.x**: the latest (7.1) is outside what Next's lint config supports |
| Tailwind CSS | Keep | |
| Supabase | Keep | Free projects pause after a week of low activity, which could happen during review. New tables need explicit grants. Use the new `sb_secret_` key; the old `service_role` key is being retired in early 2027 |
| Vercel | Keep | The free plan is for non-commercial use: fine here, but a real Meterline launch would need Pro. Scheduled jobs run at most once a day |
| Resend | Keep | Needs a verified domain. 100 emails a day on the free plan |
| Vitest | Keep | |
| Claude API | Keep | The plan names no model. Use `claude-haiku-5-5` ($0.10 in / $0.50 out per million tokens) |

**Missing from the plan, and needed:**

| Add | For |
|---|---|
| Zod | The plan requires runtime validation but names no library |
| `@supabase/supabase-js`, `@anthropic-ai/sdk`, `resend` | Official clients |
| Playwright + axe | Browser and accessibility tests |
| PGlite | Testing the database functions in CI without Docker |
| Lighthouse | Checking the score limits. Needs Node 22.19+; this machine has 22.13 |
| A domain | Email. GitHub's Student Pack lists free ones (.me, .tech, some .app and .dev) |

**Not needed:** Redis, a queue, an ORM, a chart library, an auth provider. Reasons are in [decisions.md](../decisions.md).

## Provider data the plan assumes but shouldn't

Checked on the official pages on 2026-12-20. Re-check each when entering it in the catalog.

| Provider | Finding | Effect |
|---|---|---|
| DeepSeek | Two models only; peak prices are double off-peak; no batch API mentioned | Document the missing mid tier. Use a time-weighted price |
| Groq | Publishes prices for only two text models; both Llama models are "Contact Sales" | Use Together AI as the open-weight host |
| Together AI | Many open-weight models with cached prices, but no Llama on its serverless list | Llama was only the brief's example, so this still qualifies |
| OpenAI | Separate cache-write and batch-cached prices | Both belong in the catalog |
| Google | The plan's pricing link now redirects to `aistudio.google.com/docs/pricing` | Cite the new URL |
| Mistral | Some models have no cached price | Caching must be optional per model |
| Anthropic | Batch and caching discounts combine. Haiku 5.5 costs 5x more above 100k-token prompts | The catalog needs prompt-length price bands |

## Full requirement check

| Requirement | Plan | Action |
|---|---|---|
| 1. Workload input, 6 providers, 3 sizes, multiple lines, persistence | Covered | Items 8, 10 and the provider table |
| 2. AI intake, schema, review, inferred marks, fallback, `PROMPTS.md` | Covered | Name the model and timeout |
| 3. Cost engine, all 5 levers, order, tiers, sources | Partly | Items 6 to 9 |
| 4. Results page, top 3, chart, both thresholds | Covered | Items 6, 14 |
| 5. Leads, storage, email | Partly | Item 3 |
| 5. Abuse protection | **Missing** | Item 1 |
| 6. Public URL, private data removed, share image, X tags | Covered | No free-text labels on lines, since they could leak a company name |
| TypeScript, framework justified, no builders or templates | Covered | |
| Lighthouse 85 / 90 / 90 on mobile | Late | Item 5 |
| No secrets, LLM calls on the server | Partly | Item 11 |
| $5/day LLM limit | **Missing** | Item 1 |
| Public repo, live URL, Google Form | Covered | |
| 14 required files | All listed | Formats: items 12, 13 |
| 8+ tests (5 engine, 2 LLM validation, 1 double-counting) | Covered | [Test plan](delivery.md#tests) |
| CI with lint, type-check, tests on push to `main` | Late | Item 5. Written already |
| 5+ commit days, 6 log entries | **Fails as scheduled** | Item 2. No spare day |
| 3 real customer conversations | Covered | Biggest outside risk: this is Christmas week. Send requests today |
| Business files (25 points) | Covered | The plan's $1M ARR arithmetic is correct |
| Bonuses deferred | Covered | |
