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
