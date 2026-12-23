# Unit economics

<!-- 300 to 700 words. Show the maths and label every assumption. -->

Meterline is fictional, so **(A)** marks my assumptions. The rest is arithmetic, the brief's 20% discount, or a figure from the app.

## What a customer is worth

Meterline sells capacity at 20% off list price. For every $100 of list-price usage:

| | |
|---|---:|
| Customer pays Meterline | $80 |
| Meterline pays the provider, buying in bulk at 40% off **(A)** | $60 |
| Gross profit | $20, a **25% margin** |

| | |
|---|---:|
| Contract **(A)** | $12,000 a year |
| Gross profit, 25% | $3,000 a year |
| Average stay **(A)** | 2 years |
| **Lifetime gross profit** | **$6,000** |

**The catch: our tool shrinks what Meterline sells.** The example report cuts a $4,000 bill to $448. At 20% off, the remainder is worth only $4,304 a year to Meterline. A $12,000 contract needs $1,250 a month of list-price usage *left after* the savings. At the example's rate of saving, that team spends about $11,150 today.

So the best lead is the largest remaining bill, not the largest saving. We store both, and sales should sort by the first.

## Acquisition cost by channel

Nothing is spent on ads, so the cost is time, at $50 an hour **(A)**.

- A call takes 2 hours with preparation, and 1 in 5 becomes a customer **(A)**: $100 ÷ 20% = $500.
- Setting up a customer takes 6 hours **(A)**: $300.
- So every customer costs **$800** before any marketing.

On top of that, 3% of reports lead to a call **(A)**. For bill reviews I use 20% **(A)**, because each company is hand-picked.

| Channel from [GTM.md](GTM.md) | Hours | Reports | Cost per report | Cost per customer |
|---|---:|---:|---:|---:|
| Bill reviews | 25 | 25 | $50.00 | $2,050 |
| Show HN and newsletters | 15 | 50 | $15.00 | $3,300 |
| Community answers | 10 | 15 | $33.33 | **$6,356** |
| Routing index, from month 2 | 16 | 200 | $4.00 | **$1,467** |
| Shared report links | 0 | 10 | $0 | $800 |

Community answers cost more than a customer is worth. I'd do them for one month to learn, then stop. AI adds almost nothing: it runs on a free tier, and our own cap is $4 a day.

## Conversion needed: report, call, customer

3% of reports book a call and 20% of calls buy, so 0.6% of reports become customers: **1 in 167**. For comparison, one [published benchmark](https://growigami.com/blog/b2b-saas-sales-funnel) puts the median sales opportunity at 22% won.

Share of reports that must book a call, with 20% of calls buying:

| Cost per report | To break even ($6,000) | For a healthy 3 to 1 ($2,000) |
|---:|---:|---:|
| $4 | 0.4% | 1.7% |
| $10 | 1.0% | 4.2% |
| $25 (first month's average) | 2.4% | 10.4% |

At 3%, every row breaks even, but a report can cost **$7.20 at most** to reach 3 to 1. The first month misses that. The routing index and shared links are what fix it.

## What must be true for $1M ARR in 18 months

$1,000,000 ÷ $12,000 = **84 active customers**. With a 2-year stay, about 4.2% leave each month, so Meterline must win more than 84.

| | $12,000 contracts | $24,000 contracts |
|---|---:|---:|
| Active customers needed | 84 | 42 |
| New customers a month | 6.5 | 3.3 |
| Customers won over 18 months | 118 | 59 |
| Calls a month | 33 | 16 |
| **Reports a month** | **1,090** | **545** |

All of these must hold:

1. **About 1,090 finished reports a month on average**, 11 times my first-month target. Communities won't do that. The routing index and shared links must.
2. **3% book and 20% buy**, month after month.
3. **Customers stay two years** while list prices fall. A price cut shrinks our revenue with no customer leaving.
4. **Teams still spend $1,250 a month after optimising.** This is the one I trust least.

If the fourth fails, more traffic won't help. I'd aim at bigger teams, where $24,000 contracts halve the reports needed, or charge for the gateway instead of only reselling capacity.
