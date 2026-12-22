# Architecture

Design as of 2026-12-20. The landing page, workload form, price catalog, cost engine, schemas and database migration exist so far. Update it when the code differs.

More detail: [data model](docs/data-model.md) · [API](docs/api.md) · [testing, CI and deployment](docs/delivery.md) · [decisions](decisions.md)

## System diagram

```mermaid
flowchart LR
  subgraph Browser["Frontend (browser)"]
    Form[Workload form<br/>saved in localStorage]
    EngineB[Cost engine]
    Results[Results page]
    Form --> EngineB --> Results
  end
  subgraph Server["Backend (Next.js on Vercel)"]
    API["/api/v1/*<br/>validate, rate limit"]
    EngineS[Same cost engine]
    Page["/report/:id page and share image"]
    Cron[Daily job]
    API --> EngineS
  end
  subgraph Infra["Infrastructure"]
    DB[(Supabase Postgres)]
    LLM[Gemini 3.5 Flash-Lite]
    Mail[Resend]
  end
  Form -->|"plain English text"| API
  Results -->|"share or save"| API
  API --> DB
  API -->|"budget reserved first"| LLM
  API --> Mail
  Page --> DB
  Cron --> DB
  Cron --> Mail
```

## Boundaries

One repo and one deployment, with hard lines inside it.

| Layer | Owns | Must never |
|---|---|---|
| **Core** `lib/engine`, `lib/pricing`, `lib/contracts.ts` | Cost engine, price catalog, quality tiers, shared Zod schemas | Import React, Next, the database or the network. Read the clock |
| **Frontend** `app` pages, `components` | Form, results, report page, accessibility | Hold a secret, contact Supabase, Gemini or Resend, or do its own cost maths |
| **Backend** `app/api`, `lib/intake`, `lib/database` | Validation, rate limits, LLM calls, storage, email | Trust totals sent by the browser. Return lead data |
| **Infrastructure** `supabase/`, `.github/`, Vercel settings | Schema, database functions, CI, schedules, secrets | Contain product logic |

Two things enforce this: ESLint `no-restricted-imports` rules, and `import 'server-only'` at the top of every file that uses a secret, which breaks the build if browser code imports it.

## Data flow: plain English to report

1. The visitor writes a description (2,000 characters at most) and it goes to `POST /api/v1/intake`.
2. The server checks the rate limit, reserves the worst-case cost against the daily cap, then calls Gemini with a JSON schema.
3. The reply is validated again with Zod. Each field is marked `stated`, `inferred` or `missing`.
4. The visitor reviews and edits the lines. **Nothing is calculated until they confirm.**
5. The engine runs in the browser, so results are instant and need no server.
6. On *Share* or *Save*, the workload goes to `POST /api/v1/reports`. The server recalculates it and stores a permanent snapshot.
7. The report is public at `/report/:id`. Saving by email adds a lead in a separate table and queues the email.

If step 2 or 3 fails for any reason, the visitor keeps their text, sees a clear message and uses the manual form.

## Cost engine

The engine is one pure function: `(workload, catalog) → report`. For each line it finds the models that meet the quality requirement for that task and cost no more than the current one at list price. It prices each through every lever and picks the lowest final cost.

Levers are applied in this order. Each is priced on what the previous one left:

| Order | Lever | Why here |
|---|---|---|
| 1 | Downgrade | Sets the prices everything else depends on |
| 2 | Routing | Splits traffic between models, and each model has its own cache |
| 3 | Batch | Splits what remains into "now" and "can wait" |
| 4 | Caching | Applies only to live traffic, at the chosen models' cache prices |
| 5 | Meterline 20% | A commercial discount on the final bill. Shown separately, never in the headline |

A lever's saving is the bill before it minus the bill after it, so the parts always add up to the total.

**Worked example.** 200,000 chats a month, 3,000 tokens in, 400 out, 60% repeated prefix, 25% can wait, 30% easy. Opus 5.5 moves to Sonnet 5.5, with easy requests on Haiku 5.5. This shows the arithmetic, not a tier recommendation.

| Step | Monthly cost | Saving |
|---|---:|---:|
| Today | $4,000.00 | |
| Downgrade | $2,000.00 | $2,000.00 |
| Routing | $1,430.00 | $570.00 |
| Batch | $1,251.25 | $178.75 |
| Caching | $884.91 | $366.34 |
| *With Meterline* | *$707.93* | *$176.98* |

Real saving: **$3,115.09**. Working out the four levers separately and adding them gives $5,038, which is more than the whole bill. That is the double-counting test.

**Assumptions to defend:**

- **Cache hits depend on traffic.** With requests arriving at random, hit rate = `1 − e^(−requests per cache lifetime)`. For a 5-minute cache that is 99% at 40,000 requests a month but 11% at 1,000, where write fees make caching a loss. The engine then skips it. Assumes one shared prefix.
- **Batch traffic gets no caching saving.** Cache hits inside a batch aren't guaranteed, so this understates savings.
- **Routing applies only to "good enough is fine".** "Must stay frontier" forbids it, and "cheapest that works" is already on the smallest suitable model. The easy share is 30%, or 15% for code and agents. The source is in [MODEL_TIERS.md](MODEL_TIERS.md).
- **DeepSeek** costs twice as much at peak hours. It is priced at peak when recommended and off-peak when it is the visitor's current model, so savings are understated.
- **Automatic caching is already in today's bill.** OpenAI, Gemini, DeepSeek and Together cache without being asked, so visitors on them aren't offered it as a saving.
- **Short prompts can't be cached.** The repeated part must reach the provider's minimum: 512 tokens for Claude 5.5, 1,024 for OpenAI and 4,096 for Gemini.
- **Long prompts cost more** on OpenAI (over 272,000 tokens) and Haiku 5.5 (over 100,000). The average prompt decides the price.
- **Token counts are assumed to stay the same after a switch.** They may not, and the results page must say so.
- **Thresholds** ($50 and $1,000) use savings *before* the Meterline discount.

## Why this stack

- **Next.js:** the product needs a fast static landing page, server endpoints that hide keys, and per-report share images. It does all three in one deployment.
- **TypeScript + Zod:** one schema gives the types, the API validation and the LLM output check.
- **Supabase Postgres:** leads and reports are relational, and the spend cap needs atomic updates.
- **Vercel and Resend:** least setup for the time available.
- **Gemini 3.5 Flash-Lite, free tier:** extraction is a small-model job. A cost tool that used a frontier model for it would contradict itself.

Deliberately absent: Redis, a queue, an ORM and a chart library.

## Keeping LLM cost and latency bounded

| Control | Value |
|---|---|
| Input | 2,000 characters, rejected before any spend |
| Output | `max_output_tokens` 2,000 (thinking included), thinking level `low`, at most 6 lines per description so the reply isn't cut off |
| Time | 20 seconds in all. Up to two retries inside that, only when Google says it is busy (503) |
| Per visitor | 5 calls per 10 minutes, 20 per day |
| **Daily cap** | **$4.00**, leaving $1 of margin under the $5 limit |
| Outer limit | A Google project with no billing account, so it can't be charged. Google refuses calls past its free limit |

**How the cap holds.** Before each call, one atomic database update books $0.009, above the worst case of $0.0083 (11,000 tokens in, 2,000 out). If that would pass $4.00, the call isn't made. Afterwards the booking is replaced by the call's own cost, about $0.002. These are Google's paid prices: the free tier charges nothing, but the cap already holds if billing is turned on. If the server crashes mid-call, the full booking stays, so mistakes overcount.

**When the cap is hit,** Google's free limit is used up, or the database can't be reached, the intake returns `AI_UNAVAILABLE` and the manual form opens with the visitor's text kept. Everything else works. Our cap resets at midnight UTC, Google's limit at midnight Pacific time.

## Scalability, speed, reliability, security

### Scalability
- Calculations run in the browser, so they cost the server nothing.
- Reports never change, so their pages and images are cached at the CDN.
- Functions keep no state. Anything shared lives in Postgres.

### Speed
- Targets: LCP under 2.5 s on mobile, intake under 4 s typical and 8 s at most, other endpoints under 500 ms.
- Landing page is static. The chart is plain SVG. Fonts are self-hosted.

### Reliability
| If this fails | Then |
|---|---|
| Gemini | Manual form |
| Database | Calculator still works, cached reports still load, saving shows a retry message |
| Resend | The lead is already saved and the email is retried daily, up to 5 attempts |
| A double click or network retry | An idempotency key prevents duplicates |
| Supabase idle pause | The daily job queries the database. An outside uptime check is the backup |

### Security
| Risk | Control |
|---|---|
| LLM bill run up | The cap and limits above |
| Scripts hitting endpoints | Vercel firewall rule on `/api/*`, then exact per-IP limits in Postgres |
| Using our form to spam someone | 3 emails per address per day, 80 in total, plus a hidden trap field |
| Lead data leaking | Leads live in their own table, and the report page never queries it. No free text in reports |
| Database exposed | Only the server has a key. Row-level security on, with no browser access |
| Faked savings | The server recalculates every report |
| Prompt injection | The model has no tools, and its output is limited to schema fields the visitor reviews |
| Leaked secrets | Validated server-only settings, secret scan in CI, GitHub push protection |
| Guessable report links | 96-bit random IDs. Reports are marked `noindex` |
| Cross-site requests and scripts | Origin check on every POST, plus CSP, HSTS and `nosniff` headers |

IP addresses are stored only as keyed hashes and deleted within about 3 days. The visitor's description is never stored or logged.

## External services

| Service | Used for | Free limit | Needed by |
|---|---|---|---|
| Vercel | Hosting, CDN, firewall, daily job | 1M function calls a month, daily schedules | Dec 20 |
| GitHub | Code and CI | Free for public repos | Dec 20 |
| Domain + DNS | Email sending, site address | Student Pack or paid | **Order Dec 20** |
| Supabase | Database | 500 MB, pauses when idle | Dec 22 |
| Gemini API | Plain-English intake | Free. The limit is shown in Google AI Studio | Dec 22 |
| Resend | Report email | 100 a day, 3,000 a month | Dec 23 |
| Uptime monitor | Outage alerts | Optional | Dec 23 |

Call requests are stored as leads, so no booking service is needed. Provider prices are entered by hand from official pages. `npm run check:prices` compares them with LiteLLM and OpenRouter and reports differences, but never changes them.

## At 10,000 reports a day

Traffic isn't the problem: 10,000 a day averages one every 9 seconds. The free limits are.

| Limit | What breaks | Change |
|---|---|---|
| Database size | At an estimated 6 KB a report, 60 MB a day fills 500 MB in about 8 days | Supabase Pro, then archive old reports |
| Email | If 20% save, that is 2,000 a day against 100 | Paid Resend, and a queue instead of a daily retry |
| Vercel | Over 1M calls a month, and commercial use isn't allowed | Vercel Pro |
| LLM cap | If half use the AI intake, about $3.15 a day. It fits, barely | Cache the prompt, raise the cap deliberately |
| Rate-limit writes | Every request writes to Postgres | Move the counters to Redis |
| Price updates | Manual edits become risky | Prices in a versioned table with review and a change alert |
