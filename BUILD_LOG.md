# Build log

## Day 1 -- 2026-12-19
**Hours worked:** 2
**Shipped today:** No code. Read the brief, researched GitHub repositories that work on LLM cost optimisation, and wrote a build plan.
**Learned:** The main ways to cut an LLM bill: prompt caching, routing requests to cheaper models, trimming the context and batch processing. Also how API billing works, with input and output tokens charged separately.
**Stuck on:** Fitting the work into the days left.
**Tomorrow:** Check the plan against the brief, then set up the project.

## Day 2 -- 2026-12-20
**Hours worked:** 2.5
**Shipped today:** Checked the plan against the brief and fixed the gaps, including missing abuse protection. Designed the architecture, database and API. Set up Next.js, CI, the landing page, validation schemas and the first tests. Built the price catalog (34 models, six providers), the quality tiers and the cost engine with its tests. Built the workload form, with entries that survive a reload and a short result. Made the landing page example and the calculator update live, with sliders. Added nine display currencies. Assumption: the deadline is 24 December, 11:59 PM IST.
**Learned:** Savings can't simply be added up. Counting each one against the full bill "saved" $5,038 on a $4,000 bill, so each change is now priced on what the last one left.
**Stuck on:** Two buttons were missing when I opened the calculator in Chrome. They had been hidden at desktop width on purpose, and the tests missed it. Both now show at every size, with a test for it.
**Tomorrow:** The results page, then the plain-English intake.

## Day 3 -- 2026-12-21
**Hours worked:** 3
**Shipped today:** The results page. Headline figures for today's bill, the bill after changes and the yearly saving. Meterline's offer when the saving passes $1,000 a month, and an honest "already efficient" message under $50. A chart of what each change saves. For each workload: the changes, a one-sentence reason and the three best model options with their trade-offs. Words like tokens, batch and caching open a short explanation. The results animate in, with a reduced-motion version.
**Learned:** The model with the cheapest list price isn't always the cheapest bill. Once caching and batch discounts are counted, a dearer model can win, so the options are ranked by the final bill.
**Stuck on:** The accessibility test failed on text contrast, but the colours were fine. It was checking the figures while they were still fading in. The tests now wait for the animation to finish.
**Tomorrow:** Saving and sharing reports, the email and call forms, and the plain-English intake.

## Day 4 -- 2026-12-22
**Hours worked:** 3
**Shipped today:** Finished the plain-English intake, which I'd started the evening before: describe a workload and the AI fills in the form, marking what it estimated and what's missing. It has limits per visitor and a $4 daily cap. Moved it from Claude Haiku to Gemini's free tier. Saved reports in Supabase, each with a public page and a preview image that never show an email or company. Added the email, price-alert and call forms. Filled in `PROMPTS.md`. Put the app live on Vercel. Assumption: a free AI tier is fine for this project, as long as the page says Google may use the text.
**Learned:** A free AI service can be busy or slow. 3 of the first 17 real calls failed, so the app now retries, and it falls back to the normal form if the AI doesn't answer.
**Stuck on:** CI failed on code that passed on my computer. The accessibility check was reading text while it was still fading in, and the secret scan mistook a made-up test ID for a real key. On the live site, the AI box also timed out when Google was slow, so I raised its limit from 8 to 20 seconds.
**Tomorrow:** User interviews, the business documents, screenshots and the demo video.

## Day 5 -- 2026-12-23
**Hours worked:** 2.5
**Shipped today:** Looked at four other LLM cost calculators and added what fits the brief: a table comparing all 34 models on each workload, a prompt token counter, requests per day, cost per 1,000 requests and the date prices were checked. Wrote `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md` and `LANDING_COPY.md`. Added the live link, screenshots and trade-offs to the README. Checked the live site with mobile Lighthouse and made pages load less code. Assumption: the contract size, margin and conversion rates in `UNIT_ECONOMICS.md` are my estimates, marked (A).
**Learned:** The tool shrinks the bill Meterline earns from. So the best lead is the company with the largest bill left after the savings, not the one with the largest savings.
**Stuck on:** The Lighthouse performance score for the same report page ranged from 60 to 100 on my computer, so one run proves little. I ran it seven times and used the median, 93. I also found that the results could stay almost hidden at the bottom of the screen after submitting, so the page now scrolls to them.
**Tomorrow:** User interviews, the retrospective, the demo video and submitting.

## Day 6 -- 2026-12-24
**Hours worked:** 3
**Shipped today:** Wrote the retrospective. Made the demo video with Claude Code, recorded from the live app. Checked every file against the brief again. Trimmed `GTM.md` and `UNIT_ECONOMICS.md` to fit the word limit, refreshed the exchange rates and rechecked all 34 model prices. Did not finish the three user interviews: I got two short written replies, and `CUSTOMER_CONVERSATIONS.md` says so.
**Learned:** Some work needs no LLM. An engineer told me many of their cases never needed one at all. CostLens only compares models, so it misses that saving.
**Stuck on:** The demo video. Showing the whole app in under 90 seconds meant choosing what to leave out.
**Tomorrow:** Nothing left to build, as this is the last day. Next I'd have those three conversations, then let people enter the share of requests that need no LLM.
