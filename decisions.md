# Decisions

Add a row when a choice would be expensive to reverse or someone will ask "why?". Don't delete old rows: mark them **Replaced by Dn**. Reversals feed `RETRO.md` question 2.

The README still needs its own "Decisions" section with 5 trade-offs. ★ marks good candidates.

## Open

| # | Question | Recommendation | Needed by |
|---|---|---|---|
| O2 | Domain | `costlens.me`, free with the Student Pack if eligible | Dec 20 |

## Product and cost engine

| # | Decision | Why | Trade-off | Revisit when |
|---|---|---|---|---|
| D1 ★ | Levers run in order: downgrade, routing, batch, caching, Meterline | Each is priced on what's left, so nothing is counted twice | The order affects each lever's share, though not the honesty of the total | Interviews show it confuses people |
| D2 ★ | Meterline's 20% stays out of the headline and thresholds | Otherwise every efficient setup appears to have savings | A smaller headline number for a lead-generation tool | Never, without asking users |
| D3 ★ | Cache savings depend on request volume | At low traffic, write fees make caching a loss | Assumes evenly random traffic and one shared prefix | Real usage data is available |
| D4 | Pick the model with the lowest *final* cost | The cheapest list price may lack batch or caching | Slightly more calculation | |
| D5 | No routing on "must stay frontier" | It would break the user's own requirement | Shows less saving | Interviews say otherwise |
| D6 | Batch traffic gets no caching saving | Cache hits in batches aren't guaranteed | Understates some savings | A provider guarantees them |
| D7 | Ask whether a line already caches or batches | Some providers cache automatically, so the saving may already be in the bill | Two extra inputs | |
| D39 | Blank percentages count as 0 | People who don't know still get a result, and we claim no saving for it | Understates savings | Many visitors leave them blank |
| D40 | Nothing is guessed from an unclear number such as "40.000" | It could mean 40 or 40,000, a 1,000-fold error | One more error message | |
| D41 | The bill updates as people type, with no request to a server | The engine is plain TypeScript, so it runs in the browser and the answer is instant | The prices and the engine are part of the page download | The catalog grows past a few hundred models |
| D42 | The landing example compares every provider | It gives the same answer as the calculator for the same numbers | The first recommendation people see may be a switch to another provider | |
| D43 | Nine display currencies, from dated European Central Bank rates kept in the repository | Visitors think in their own currency, and a stored rate needs no API key and can't fail | Rates are as old as the last `npm run update:rates` | |
| D44 | Providers' prices and the $50 and $1,000 thresholds stay in US dollars | Providers bill in dollars, and the source page has to match what we show | Two currencies on one page for some visitors | |
| D46 | The top three options are three different main models, ranked by final bill after every saving | Comparing list prices would hide that a model's discounts can make it cheapest (D4), and three versions of one model tell people nothing | A model that is cheap but lacks the routing pair it needs may rank lower than its list price suggests | Interviews ask for list prices |
| D47 | Each workload's reason and each trade-off are written by code from the catalog and the engine's numbers | The brief allows an LLM only for intake, and a generated sentence can't claim more than the numbers show | The wording is plainer and more repetitive | |
| D48 | The lever chart is one bar of today's bill, split into what each lever removes and what's left to pay | The parts add up to the bill, so double counting would be visible at a glance | Small levers are too narrow to label inside the bar, so a list below gives every figure | |
| D49 | Words a founder may not know are underlined and open a short explanation in the browser's own popover | Tokens, tiers, batching and caching decide the saving, and a reader who doesn't know them can't trust it. A popover needs no script and handles touch, keyboard and Escape | Only the first use in each block is underlined, so a reader may have to look back | |
| D50 | The results arrive as one sequence: figures rise and count up, a highlighter marks the saving, and lower sections play when they scroll into view | It makes the saving the thing people look at first, on the page they share. Content is visible by default, and reduced motion keeps the order without the movement | Automated accessibility checks must wait for the entrance to finish | |
| D45 | Dropdowns are native `<select>`s, styled where the browser allows it | Keyboards, screen readers and phone pickers keep working, with no library | Browsers without `appearance: base-select` show their own list | |
| D65 | Each workload can be compared on every model we price, priced by the same function as the recommendation | Four calculators we studied (Bifrost, OpenReplay, LiteLLM, Economize) list every model. Ours adds the bill after discounts and why each model does or doesn't fit, which theirs leave out | A longer page, so it stays closed until asked for. A saved report has no full list, because it stores only the models it mentions (D55) | |
| D66 | A model that costs more on a plain switch is never recommended, even where its discounts would make it cheapest | Savings are counted lever by lever, and the first step can't be a price rise. In 5,000 random workloads this passed over a lower bill in 28 (0.6%). The full comparison shows those models and says why | A few visitors have to spot the extra saving themselves | Those cases turn out to be common in real reports |
| D67 | Tokens in a pasted prompt are estimated in the browser, with no tokenizer library | Input tokens are the number founders are least likely to know. Each provider counts differently, so an exact count would be right for only one. Against Google's counter it was within 7% for English and most code, and the text never leaves the page | Up to 26% out for some languages, so it is shown to two significant figures | |
| D68 | Requests can be entered per day, and count as 30 days | Many people know their daily traffic, not their monthly total. The API and engine still take months only | One more choice in the form | |
| D8 | Older models can be chosen but never recommended | People still use them, including in the brief's example | More prices to maintain | |
| D9 | Together AI is the open-weight host | Groq publishes prices for only two text models | No Llama on its serverless list | Groq publishes more |
| D32 ★ | Quality tiers come from public scores and fixed cutoffs | Anyone can check why a model was placed | The cutoffs are our judgement, and scores are at maximum effort | A per-task benchmark covers all our models |
| D33 | 30% of requests count as easy, 15% for code and agents | Below the weakest result in the RouteLLM study | The study is from 2024 | Newer research, or real usage data |
| D34 | DeepSeek is priced at peak when recommended, off-peak when already used | Understates savings, never overstates them | Not exact for anyone | Visitors can say when their traffic runs |
| D35 | Automatic caching counts as already in use | Otherwise we'd sell people a discount they already get | Understates savings if their prompts are badly ordered | |
| D36 | Models with a shutdown date are never recommended | Nobody should migrate twice | | |

## Architecture

| # | Decision | Why | Trade-off | Revisit when |
|---|---|---|---|---|
| D38 | Keep the name CostLens | Already used across the app, repository and docs | `costlens` is also an npm package for LLM cost tracking, and the .com, .dev and .app domains are taken | A real launch |
| D10 | One Next.js app, not separate frontend and backend | One deployment and shared types | Boundaries need lint rules | A second client needs the API |
| D11 ★ | The engine runs in the browser *and* on the server | Instant results, and nobody can fake a report | Engine code ships to the browser | |
| D12 | Reports are permanent snapshots stored as JSON | Shared links must not change | Harder to query single lines | Reporting needs it |
| D13 | Prices live in code, not the database | Every change is reviewed, tested and sourced | A price change needs a deploy | Prices change weekly |
| D37 | Community price lists only check ours, never feed it | They disagree with official pages at times | Updates stay manual | Prices change weekly |
| D14 ★ | Postgres handles rate limits and the spend cap, not Redis | One less service, and the cap needs atomic updates | One write per request | About 10,000 reports a day |
| D15 | Emails go through a database outbox | A Resend outage can't lose a lead | On the free plan, retries run only daily | Vercel Pro |
| D16 | The browser never contacts Supabase | No public database surface to secure | Every read passes through our server | |
| D17 | The chart is hand-written SVG | Protects the mobile speed score | More work than a library | More chart types are needed |
| D18 | Call requests are saved as leads, with no booking tool | Meterline is fictional, so there is no calendar | One less polished step | A real launch |
| D55 | A saved report carries the prices and tiers it was worked out from | Its sentences quote list prices, so reading today's catalog would let an old report contradict its own figures | A few more KB per report | |
| D56 | A report page is built once, on its first visit, then served as a static page | A missing report gets a real 404, link previews get their tags, and a shared link costs one database read however many people open it | The first visitor waits for the database | Reports can be edited |
| D57 | `/report/example` is a real calculation at a fixed address | A visitor can see a finished report before entering anything, and the page and its image can be tested with no database | One address that isn't a random ID | |
| D58 | Nothing is saved until the visitor asks for a link, an email or a call, and all three share one saved report | Results are free to look at, and one click never makes two reports | The page keeps an idempotency key per workload | |
| D59 | Email is one `fetch` to Resend, not its SDK | It is one request. The outbox ID is the idempotency key, so a retry can't send twice | We write the timeout ourselves | We need more of its API |
| D60 | Price alerts are recorded, then sent by hand after a price change | Prices are updated by hand too (D13), and a wrong automatic alert costs more trust than a late one | Someone has to remember | Prices change weekly |

## AI

| # | Decision | Why | Trade-off | Revisit when |
|---|---|---|---|---|
| D19 ★ | Claude Haiku 5.5 does the intake | Extraction is a small-model job, at about $0.0006 a call | May miss subtle wording that a larger model catches | Replaced by D61 on Dec 22 |
| D20 ★ | Reserve the worst-case cost before each call, capped at $4 a day | A cap checked afterwards can be overrun by simultaneous calls | A crash wastes a little of the day's budget | |
| D21 | If the cap can't be checked, the AI is switched off | Cost safety matters more than convenience | A database outage also disables intake | |
| D22 | LLM calls are retried only when Google answers 503 (busy), at most twice and inside the same time limit | The free tier is often busy for a moment: 3 of our first 17 real calls failed, then 12 of 12 worked with two retries. The manual form is still the fallback | A busy moment can add about 2 seconds | Failures pass 2% |
| D23 | Unknown values stay empty | Invented numbers would destroy trust | More for the visitor to fill in | |
| D51 | Structured outputs shape the reply, and our own code checks it again with Zod | A shaped reply can still be cut off. Reading it ourselves keeps the token counts of a bad reply, so its cost is still booked | A few more lines than an SDK helper | |
| D52 | A call that times out or errors keeps its worst-case booking | It may still be billed, and counting too much is the safe side of D20 | Each failure uses $0.009 of the day's $4 | Failures pass 2% |
| D53 | The describe box appears only when `INTAKE_ENABLED` is true at build time | A box that always fails is worse than none, and the key and database arrive after the form | Turning it on or off needs a redeploy | |
| D54 | After filling the form, one summary names what was estimated and what is still needed for each workload | It needs no change to every field, and the visitor still reviews before anything is calculated | The visitor has to find each named field | Interviewees miss an estimated value |
| D61 ★ | Gemini 3.5 Flash-Lite on Google's free tier does the intake, instead of Claude Haiku | It costs nothing to run. It is still a small model doing a small-model job | Google may use the text and its reviewers may read it, so the page says so beside the box. Free limits are lower | Real customers use it, or the free limit runs out |
| D62 | The intake is switched off for visitors in the EEA, Switzerland and the UK | Google's terms allow only the paid tier there | They fill in the form by hand | We move to a paid tier |
| D63 | Free calls are still counted at Google's paid prices | The daily cap keeps limiting use, and it already holds if billing is turned on | The recorded cost isn't money we spent | |
| D64 | The intake waits up to 20 seconds, not 8 | On the evening of Dec 22, 3 of 10 test calls to Google's free tier took 8 to 11 seconds, and a live visitor's try timed out | A visitor may wait longer before being sent to the form | We move to a paid tier, or most calls finish in 3 seconds |

## Security, privacy and delivery

| # | Decision | Why | Trade-off | Revisit when |
|---|---|---|---|---|
| D24 | No free-text names on workload lines | They could expose a company on a public page | Labels are generic | |
| D25 | The visitor's description is never stored or logged | It may contain confidential details | Harder to debug the prompt | Visitors can opt in |
| D26 | Reports are hidden from search engines | Links are meant to be shared, not discovered | No search traffic from reports | |
| D27 | CSP allows inline scripts | Strict nonces would stop pages being static and cached | Weaker script protection | User-written content is ever displayed |
| D28 | TypeScript 6.0, not the latest 7.1 | Next's lint setup doesn't support 7.1 yet. ESLint 10 was tested and works | Not the newest version | Its supported range widens |
| D29 | Submit on Dec 24, the deadline, not Dec 23 | Dec 20 to 24 gives exactly the 5 commit days required; Dec 23 gives 4 | No spare day, so every day needs a commit | |
| D30 | Merge commits, not squash | The reviewer reads the daily history | Noisier log | After submission |
| D31 | Tests run the real migration on PGlite | Checks the spend cap and permissions in CI without Docker | One connection, so it can't prove behaviour under parallel load | A race condition is suspected |
