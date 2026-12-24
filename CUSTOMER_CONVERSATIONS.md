# Customer conversations

**I did not complete the three interviews this file asks for. As of 24 December 2026, the number of finished 10 to 15 minute conversations is zero.** I got two short written replies. They are recorded below as what they are, not as interviews.

## What I tried

- **21 December:** emailed seven founders and developers who had written publicly about their LLM costs. None had replied by 24 December, and none of the emails bounced.
- **23 and 24 December:** asked people in public technical discussions and on LinkedIn for a 10 to 15 minute text exchange. Two people answered briefly. Neither became a full conversation.

I started too late and relied on strangers. I should have asked people I already know before I built anything.

## Reply 1: an AI/ML engineer, on LinkedIn

- **Role:** Senior AI/ML Engineer, from their public profile
- **Company stage:** not shared
- **Approximate monthly LLM spend:** not shared
- **Format:** one private message
- **Quotes:** none here. I asked to quote them and don't have an answer yet, so this is a summary in my words.

Their team sends simple cases to fixed rules and a small machine learning model, and only unclear cases to an LLM. Each LLM request has a token budget. To measure the saving, they compared token spend before and after the change, on the same number of cases.

- **Most surprising:** many of their cases never needed an LLM at all. They didn't say how many.
- **What it could change:** CostLens only compares one model with another. It could also ask what share of requests needs no model. I haven't built this.

## Reply 2: a developer planning an AI service, on GitHub

- **Role and company stage:** not shared
- **Approximate monthly LLM spend:** none yet, because the service hasn't started
- **Format:** one [public reply](https://github.com/BerriAI/litellm/discussions/60917#discussioncomment-20661799) to my question
- **Quote:** "I haven't started yet, but I signed a contract with an accounting firm. Now I'm looking for an answer for the costs and management of the AI API."

They don't pay for an LLM API yet, so they aren't the kind of user this file asks for.

- **Most surprising:** they had signed a customer before knowing what the AI would cost to run.
- **What it could change:** the calculator asks for "the model you use today". Someone who is still planning has no answer to that, so it could offer a planning mode that starts from expected volume. I haven't built this.

## What this means for the product

No user has confirmed that CostLens solves their problem. The choices in it come from public posts, other calculators and my own judgement. Talking to three people who pay for LLM APIs is the first thing I would do next.
