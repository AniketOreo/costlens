# Metrics

<!-- 200 to 500 words. Not daily active users: people use this a few times a year. -->

Targets are estimates from [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), not results.

## North Star

**Qualified calls booked each month from finished reports.**

*Qualified* means the bill left after our suggestions is still at least $1,250 a month at list price. Below that, a customer is worth less than the $12,000 contract in our plan.

People check their model bill when it jumps, a few times a year, so visits say little. Total savings shown would be easy to inflate, by suggesting worse models. A qualified call needs both sides: someone believed the numbers enough to talk, and there is a business worth serving.

## Three inputs that drive it

| Input | Assumed level | What moves it |
|---|---:|---|
| **Finished reports a month** | 1,090 for the $1M plan | Reaching more people, a shorter form, and links shared by earlier users |
| **Share that are qualified** | 15% | Reaching teams with real bills, not hobby projects |
| **Share of qualified reports that book a call** | 20% | Trust in the prices and reasons, and a clear offer |

Multiplied together: 1,090 × 15% × 20% = about 33 calls a month, or 3% of all reports.

## What to instrument first

**The finished calculation.** It is the first number in the chain, and we can't see it today. The calculator runs in the visitor's browser, so the database knows only the reports people saved, not the ones they looked at and left.

I'd record one event when results appear: the size of the remaining bill as a range, the result type (large saving, normal, or already efficient), and the site the visitor came from. No model names, token counts or IP address. The `events` table exists, but nothing writes to it yet.

Second: a shared report opened by someone else, and whether that person then runs their own. That shows if sharing works as a growth loop.

## The number that would change our direction

**Fewer than 5 qualified calls from the first 500 finished reports.**

That is under 1%, about where a $10 report stops paying for itself. If the true rate were our planned 3%, we'd expect 15, and the chance of seeing fewer than 5 would be about 1 in 1,000. So it wouldn't be bad luck.

What I'd do depends on which input failed:

- **Few reports are qualified:** we reached the wrong people. Go to larger teams directly instead of posting publicly.
- **Many are qualified but few book:** they got the answer for free and don't need us. Offer the gateway, which makes the changes for them, instead of a sales call.
