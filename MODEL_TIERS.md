# Model quality tiers

Which models are good enough for which task. The data and rules are in [lib/pricing/tiers.ts](lib/pricing/tiers.ts).

- **Tier 1, frontier:** the only tier allowed for "must stay frontier".
- **Tier 2, strong:** allowed for "good enough is fine".
- **Tier 3, capable for simple work:** allowed for "cheapest that works", and for the easy requests when traffic is split.
- **–:** not recommended for that task.

| Model | Chat | Classification and extraction | Summarisation | Code generation | RAG and Q&A | Agentic |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra | 1 | 1 | 1 | 1 | 1 | 1 |
| GPT-6.2 Sol | 1 | 1 | 1 | 2 | 1 | 2 |
| GPT-6.1 Terra | 2 | 2 | 2 | 2 | 2 | 2 |
| GPT-6 Luna | 3 | 3 | 3 | – | 3 | – |
| Claude Fable 5.2 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Opus 5.5 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Sonnet 5.5 | 1 | 1 | 1 | 1 | 1 | 2 |
| Claude Haiku 5.5 | 3 | 2 | 2 | – | 2 | – |
| Gemini Carbon | 1 | 1 | 1 | 1 | 1 | 1 |
| Gemini Neon | 1 | 1 | 1 | 1 | 1 | 1 |
| Gemini Helium | 1 | 1 | 1 | 2 | 1 | 1 |
| Gemini Hydrogen | 1 | 1 | 1 | 2 | 1 | 2 |
| Mistral Large 4 | 3 | 3 | 3 | 3 | 3 | – |
| Mistral 5 Flash | 3 | 2 | 2 | 3 | 2 | 3 |
| Mistral 5 Nano | 3 | 2 | 2 | – | 2 | – |
| DeepSeek V4.1 Flash | 3 | 2 | 2 | 2 | 2 | 3 |
| Kimi K3.1 Pro (Together) | 2 | 2 | 2 | 2 | 2 | 3 |
| DeepSeek V4.1 Flash (Together) | 3 | 2 | 2 | 2 | 2 | 3 |
| GLM-5.3 Flash (Together) | 3 | 3 | 3 | 3 | 3 | – |

Order in each provider is flagship to small. Older models can be chosen as the current one but are never recommended. The same applies to any model with an announced shutdown date, and to GLM-5.3, DeepSeek V4 Pro, Mistral Small 4 and Gemini 3.5 Flash-Lite, because we found no current score for them.

## Evidence

Scores were read on 20 December 2026. The overall score is checked against the [Artificial Analysis leaderboard](https://artificialanalysis.ai/leaderboards/models). Coding scores were read from [OpenRouter's model data](https://openrouter.ai/api/v1/models), which republishes the [Artificial Analysis Coding Agent Index](https://artificialanalysis.ai/agents/coding-agents).

| Model | Intelligence Index | Coding Agent Index |
|---|---:|---:|
| Claude Fable 5.2 | 62 | 58 |
| GPT-6.3 Astra | 61 | 55 |
| Gemini Neon | 59 | 59 |
| Claude Opus 5.5 | 55 | 58 |
| Gemini Carbon | 55 | 55 |
| Gemini Helium | 55 | 50 |
| GPT-6.2 Sol | 54 | 50 |
| Claude Sonnet 5.5 | 52 | 56 |
| Gemini Hydrogen | 50 | 52 |
| GPT-6.1 Terra | 47 | 49 |
| Kimi K3.1 Pro (Together) | 43 | 49 |
| DeepSeek V4.1 Flash | 38 | 49 |
| DeepSeek V4.1 Flash (Together) | 38 | 49 |
| Mistral 5 Flash | 37 | 43 |
| Claude Haiku 5.5 | 34 | 30 |
| Mistral 5 Nano | 33 | 31 |
| GLM-5.3 Flash (Together) | 26 | 37 |
| Mistral Large 4 | 24 | 41 |
| GPT-6 Luna | 24 | 26 |

## Lowest score for each tier

| Task | Score used | Tier 1 | Tier 2 | Tier 3 |
|---|---|---:|---:|---:|
| Code generation | Coding | 55 | 45 | 35 |
| Agentic and multi-step | Intelligence | 55 | 45 | 35 |
| Chat | Intelligence | 50 | 40 | 20 |
| RAG and Q&A, summarisation, classification and extraction | Intelligence | 50 | 30 | 20 |

## Where judgement was needed

- **The cutoffs are ours.** No public source says which score is "good enough" for a task. We set them higher where one mistake spoils the whole result, such as code and agents.
- **The Intelligence Index is harder than most everyday work.** It mixes agentic, coding, science and knowledge tasks, so it probably understates small models on simple ones.
- **Small models can summarise and stick to a source well.** On [Vectara's hallucination leaderboard](https://github.com/vectara/hallucination-leaderboard) (30 November 2026), GPT-5.4 nano made up facts in 3.1% of summaries and GPT-5.4 in 7.0%. That is why those tasks have a lower bar. We found no comparable source for classification and extraction, so its bar is pure judgement.
- **Scores are at each model's highest effort setting.** At lower effort, models are cheaper and weaker.
- **DeepSeek V4.1 Flash on Together** uses the score of the same model version, though Together runs it in a compressed format.

## Share of easy requests

When "good enough is fine", we assume 30% of requests are easy enough for a tier 3 model, and 15% for code and agents.

The [RouteLLM study](https://lmsys.org/blog/2024-07-01-routellm/) cut costs by over 85%, 45% and 35% on its three benchmarks while keeping 95% of GPT-4's performance. Saving 35% means moving at least 35% of requests, so 30% is below its weakest result. The study is from 2024 and used older models. Halving the share for code and agents is our judgement.

## What this doesn't tell you

A benchmark isn't your workload. Try the suggested model on your own prompts before switching. A different model may also use more or fewer tokens for the same request, which changes the saving.
