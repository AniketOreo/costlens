# Testing, CI, deployment and schedule

## Tests

The brief needs 8 (at least 5 on the engine, 2 on LLM output). List each one in `TESTS.md` as it is written.

| Level | Tool | Covers |
|---|---|---|
| Engine | Vitest | 1. Baseline by hand-checked numbers. 2. **No double counting**: the worked example saves $3,115.09, the parts equal the total, and adding levers separately ($5,038) exceeds the $4,000 bill. 3. Quality requirement respected per task. 4. Caching skipped at low volume. 5. Batch skipped when the provider has no batch price. 6. No routing on "must stay frontier". 7. Already caching or batching gives no saving. 8. Meterline's 20% excluded from thresholds. 9. Multiple lines add up. 10. Price band changes above 100k tokens |
| Catalog | Vitest | Every price has an official URL and date. `PRICING_SOURCES.md` matches the catalog |
| LLM output | Vitest | 1. Valid draft accepted. 2. Malformed JSON rejected. 3. Impossible numbers and unknown models become `missing`. 4. The brief's example gives two lines, with tagging as classification. 5. Timeout returns the fallback |
| Database | Vitest + PGlite | Cap, rate limit, lead saving, email claiming, no browser-role access |
| Privacy | Vitest | The `reports` table has no column that could hold an email or company, and leads are never logged |
| Browser | Playwright + axe | Manual journey, reload keeps the form, AI failure opens the form, no serious accessibility issues |
| Live site | By hand | Intake, save, email arrives, share preview, Lighthouse |

Tests never call the real LLM. They use saved replies, so they are free and repeatable. Prompt quality is checked separately with `npm run eval:intake`, and the results go in `PROMPTS.md`.

## CI

[ci.yml](../.github/workflows/ci.yml) runs on every push to `main` and every pull request:

1. **Verify:** lint, type-check, tests, build.
2. **Browser:** Playwright and accessibility.
3. **Secrets:** scans the whole git history.

Turn on Dependabot and GitHub push protection in the repo settings.

## Deployment

| Environment | Trigger | Database | LLM key |
|---|---|---|---|
| Local | `npm run dev` | Dev Supabase project | Optional |
| Preview | Pull request | Dev Supabase project | None, which also proves the fallback works |
| Production | Merge to `main` | Production Supabase project | Production workspace key |

**Releasing:** work on a branch, open a pull request, and merge once CI is green. Require the checks in branch protection, because Vercel would otherwise deploy a failing commit. Use **merge commits, not squash**, so the git history keeps each day's real commits.

**Database changes:** apply with `supabase db push` before merging the code that needs them. Only add in one release; remove in a later one, so rolling back stays safe.

**Rolling back:** use Vercel's instant rollback, then fix on a branch. To stop all LLM spending, set `INTAKE_ENABLED=false` and redeploy, or disable the key in the Anthropic Console, which takes effect without a deploy.

### Environment variables

All are server-only except the first. They are validated when the server starts handling requests.

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Links and share images |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Database |
| `ANTHROPIC_API_KEY`, `INTAKE_ENABLED`, `LLM_DAILY_CAP_USD` (4) | Intake |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DAILY_LIMIT` (80) | Email |
| `IP_HASH_SECRET`, `CRON_SECRET` | Rate limits, daily job |

## Schedule

**Final submission: Dec 24, 2026, 11:59 PM IST.** Aim to submit by 8 PM.

Five calendar days remain, Dec 20 to 24, and the brief needs commits on five. **Every day needs a real commit, starting today. Missing one fails the rule.**

The build log needs six entries, so Day 1 is Dec 19, when the brief was downloaded and the plan written. Log the hours actually spent that day, or `0` with a one-line reason. Don't backdate commits.

| Day | Build | Business |
|---|---|---|
| **1 · Dec 19** | Read the brief, made the plan (already done) | |
| **2 · Dec 20** | Order the domain. Scaffold, CI green, live URL. Prices and tiers with sources. **First commit** | **Message 10+ people for interviews** |
| **3 · Dec 21** | Finish prices and tiers. Cost engine and its tests. Workload form | Interview 1. Draft `GTM.md` |
| **4 · Dec 22** | AI intake **with rate limits and spend cap**. Results page and chart. First Lighthouse run | Interview 2. Draft `UNIT_ECONOMICS.md` |
| **5 · Dec 23** | Saved reports, leads, email, public page, share image. **All six features done tonight** | Interview 3. `LANDING_COPY.md`, `METRICS.md` |
| **6 · Dec 24** | Fixes only: accessibility, speed, abuse checks. Screenshots, demo video, README | `RETRO.md`, final log entry. Submit by 8 PM |

**If time runs short, cut in this order:** funnel events, extra older models, browser tests beyond one main journey, animation. Never cut abuse protection, interviews or the business files, which carry 25 points.

## Before submitting

- [ ] Live site opens in a private window and on a phone
- [ ] Email reaches an address that isn't yours
- [ ] Share link previews correctly on X and LinkedIn
- [ ] With the cap set to `0`, the manual form takes over
- [ ] The sixth quick intake request returns `429`
- [ ] No keys in the browser bundle or git history
- [ ] Lighthouse mobile on the live URL: 85 / 90 / 90 or better
- [ ] Latest commit is green; `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` gives 5 or more
- [ ] 14 required files present with exact names, six log entries in the exact format
- [ ] README has its own "Decisions" section with 5 trade-offs. `decisions.md` doesn't replace it
- [ ] The daily job has run, so Supabase won't pause during review
