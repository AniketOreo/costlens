# Go to market

<!-- 300 to 700 words. -->

Figures marked *(target)* are my estimates, not results. The money behind them is in [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md).

## Target user

**The founding engineer or first engineering lead at a seed to Series A B2B software company, 5 to 30 people, with one LLM feature live and a model bill of $2,000 to $20,000 a month.**

They chose the model, they can change it in an afternoon, and they get asked about the bill. Below $2,000 a month nobody is asking yet. Above $20,000 there is usually someone whose job is to watch it.

## The moment they need this

The monthly invoice is much bigger than the last one, and a co-founder replies "why?" to the email. The second trigger is a provider launching a cheaper model, when someone asks whether to switch.

They search for the bill, not for "LLM optimisation":

- "openai api bill too high"
- "claude vs gpt vs gemini api pricing"
- "is prompt caching worth it"
- "cheaper model for classification"

## Where they spend time online

| Place | How to show up |
|---|---|
| [Hacker News](https://news.ycombinator.com/showhn.html) | One Show HN. It asks for something people can try, ideally with no signup. CostLens shows results before asking for an email |
| [r/LLMDevs](https://www.reddit.com/r/LLMDevs/) | Answer cost questions with the maths first. Its rules limit promotion, so read them on the day |
| [Latent Space](https://latent.space/p/community/) Discord and newsletter | Join the cost threads. Pitch the newsletter a finding, not the tool |
| [MLOps Community](https://mlops.community) Slack | Same approach, in the LLM channels |
| TLDR AI newsletter | Send one surprising number with a link to the report behind it |
| X | I found no list worth naming, so I'd build one: 100 engineers who post about model bills and price changes |

I'd skip the LangChain Slack. [Its rules](https://www.langchain.com/join-community) treat a link to a company's own site as promotion.

## First 100 users in 30 days, with no paid budget

A user is someone who finishes a calculation, not someone who visits.

| Days | What I'd do | Users *(target)* |
|---|---|---:|
| 1 to 10 | **Forty hand-made bill reviews.** Pick 40 startups with a public LLM feature. Guess the workload, build a report, and send it: "I guessed 3,000 tokens in and 400 out. What did I get wrong?" Correcting me takes less effort than filling in a form | 25 |
| 11 to 14 | Fix what those 25 disagreed with | |
| 15 | **Show HN**, titled with the finding: "The model with the lowest price often isn't the lowest bill". Stay in the thread all day. Send the same finding to both newsletters | 50 |
| 16 to 30 | Answer two real cost questions a day in the communities above. Show the maths in the reply and link the report | 15 |
| All month | Report links passed to a co-founder or posted by users | 10 |
| | **Total** | **100** |

The bill reviews come first because they find mistakes in private. A wrong price found on Hacker News costs the launch.

## The channel only Meterline has

**A monthly routing index, built from the gateway's own traffic.** Meterline's gateway sees which model really handles each kind of request, and when a cheap model fails and has to be retried. Nobody publishing price tables has that. Each month it would publish, for example, how much classification work moved to small models and how often they needed a second try. Every row would link to CostLens with that workload filled in.

Only totals would be published, only for customers who agree, and never a group small enough to identify one of them. It also replaces the weakest number in the tool, our assumed 30% share of easy requests, with a measured one.

## Good week-one numbers

Week one is the bill reviews, so I'd judge replies, not traffic.

| Signal *(targets)* | Good | Stop and rethink |
|---|---|---|
| Replies to the first 25 messages | 8 or more | 2 or fewer |
| Finished calculations | 15 | Under 5 |
| Reports saving over $1,000 a month | 5 | 0 |
| Reports opened by a second person | 3 | 0 |
| Calls booked | 1 | |
| Prices or sums proved wrong | 0 | Any: fix before launching |
