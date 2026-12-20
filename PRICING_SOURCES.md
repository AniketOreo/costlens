# Pricing sources

Every price in the engine, with its official page and the date it was checked. USD per 1M tokens.

Generated from [lib/pricing/models.ts](lib/pricing/models.ts) by `npm test -- -u`. A test fails if the two differ.

- A missing caching or batch line means we found no such price published, so we count no saving.
- A cache write at the input price means the provider charges nothing extra to store.

## OpenAI
Caching prices are for the 30-minute cache. Models before GPT-5.6 have no charge for storing.

- GPT-6.3 Astra (prompts up to 272,000 tokens): input $8 / output $40 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.3 Astra (prompts up to 272,000 tokens) prompt caching: write $10 / read $0.4 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.3 Astra (prompts up to 272,000 tokens) batch: input $4 / output $20 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.3 Astra (prompts over 272,000 tokens): input $16 / output $60 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.3 Astra (prompts over 272,000 tokens) prompt caching: write $20 / read $0.8 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.3 Astra (prompts over 272,000 tokens) batch: input $8 / output $30 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts up to 272,000 tokens): input $2 / output $10 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts up to 272,000 tokens) prompt caching: write $2.5 / read $0.1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts up to 272,000 tokens) batch: input $1 / output $5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts over 272,000 tokens): input $4 / output $15 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts over 272,000 tokens) prompt caching: write $5 / read $0.2 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.2 Sol (prompts over 272,000 tokens) batch: input $2 / output $7.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts up to 272,000 tokens): input $1 / output $5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts up to 272,000 tokens) prompt caching: write $1.25 / read $0.05 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts up to 272,000 tokens) batch: input $0.5 / output $2.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts over 272,000 tokens): input $2 / output $7.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts over 272,000 tokens) prompt caching: write $2.5 / read $0.1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6.1 Terra (prompts over 272,000 tokens) batch: input $1 / output $3.75 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts up to 272,000 tokens): input $0.1 / output $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts up to 272,000 tokens) prompt caching: write $0.125 / read $0.01 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts up to 272,000 tokens) batch: input $0.05 / output $0.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts over 272,000 tokens): input $0.2 / output $0.75 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts over 272,000 tokens) prompt caching: write $0.25 / read $0.02 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-6 Luna (prompts over 272,000 tokens) batch: input $0.1 / output $0.375 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts up to 272,000 tokens): input $5 / output $30 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts up to 272,000 tokens) prompt caching: write $5 / read $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts up to 272,000 tokens) batch: input $2.5 / output $15 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts over 272,000 tokens): input $10 / output $45 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts over 272,000 tokens) prompt caching: write $10 / read $1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.5 (prompts over 272,000 tokens) batch: input $5 / output $22.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts up to 272,000 tokens): input $2.5 / output $15 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts up to 272,000 tokens) prompt caching: write $2.5 / read $0.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts up to 272,000 tokens) batch: input $1.25 / output $7.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts over 272,000 tokens): input $5 / output $22.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts over 272,000 tokens) prompt caching: write $5 / read $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 (prompts over 272,000 tokens) batch: input $2.5 / output $11.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 mini: input $0.75 / output $4.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 mini prompt caching: write $0.75 / read $0.075 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-5.4 mini batch: input $0.375 / output $2.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1: input $2 / output $8 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 prompt caching: write $2 / read $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 batch: input $1 / output $4 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 shuts down on 2027-01-14, so it is never recommended
- GPT-4.1 mini: input $0.4 / output $1.6 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 mini prompt caching: write $0.4 / read $0.1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 mini batch: input $0.2 / output $0.8 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4.1 mini shuts down on 2027-01-14, so it is never recommended
- GPT-4o: input $2.5 / output $10 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o prompt caching: write $2.5 / read $1.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o batch: input $1.25 / output $5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o shuts down on 2027-01-14, so it is never recommended
- GPT-4o mini: input $0.15 / output $0.6 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o mini prompt caching: write $0.15 / read $0.075 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o mini batch: input $0.075 / output $0.3 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-20
- GPT-4o mini shuts down on 2027-01-14, so it is never recommended

## Anthropic
Caching prices are for the 5-minute cache.

- Claude Fable 5.2: input $8 / output $40 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Fable 5.2 prompt caching: write $10 / read $0.2 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Fable 5.2 batch: input $4 / output $20 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5.5: input $4 / output $20 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5.5 prompt caching: write $5 / read $0.2 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5.5 batch: input $2 / output $10 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5.5 prompt caching: write $2.5 / read $0.1 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5.5 batch: input $1 / output $5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts up to 100,000 tokens): input $0.1 / output $0.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts up to 100,000 tokens) prompt caching: write $0.125 / read $0.01 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts up to 100,000 tokens) batch: input $0.05 / output $0.25 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts over 100,000 tokens): input $0.5 / output $2.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts over 100,000 tokens) prompt caching: write $0.625 / read $0.05 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 5.5 (prompts over 100,000 tokens) batch: input $0.25 / output $1.25 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5: input $5 / output $25 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5 prompt caching: write $6.25 / read $0.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Opus 5 batch: input $2.5 / output $12.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5: input $2 / output $10 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5 prompt caching: write $2.5 / read $0.2 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 5 batch: input $1 / output $5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 4.6 prompt caching: write $3.75 / read $0.3 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Sonnet 4.6 batch: input $1.5 / output $7.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 4.5 prompt caching: write $1.25 / read $0.1 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20
- Claude Haiku 4.5 batch: input $0.5 / output $2.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-20

## Google Gemini
From 12 January 2027, storing in the cache costs 1.25x the input price on Gemini 4 models: https://aistudio.google.com/docs/caching

- Gemini Carbon: input $4 / output $20 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Carbon prompt caching: write $4 / read $0.2 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Carbon batch: input $2 / output $10 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Neon: input $3 / output $15 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Neon prompt caching: write $3 / read $0.15 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Neon batch: input $1.5 / output $7.5 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Helium prompt caching: write $1.5 / read $0.075 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Helium batch: input $0.75 / output $3.75 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Hydrogen: input $1.5 / output $7.5 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Hydrogen prompt caching: write $1.5 / read $0.075 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini Hydrogen batch: input $0.75 / output $3.75 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini 3.5 Flash-Lite prompt caching: write $0.3 / read $0.03 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20
- Gemini 3.5 Flash-Lite batch: input $0.15 / output $1.25 per 1M tokens -- https://aistudio.google.com/docs/pricing -- checked 2026-12-20

## Mistral
Batch is 50% off: https://docs.mistral.ai/studio-api/batch-processing

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral Large 4 prompt caching: write $0.7 / read $0.07 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral Large 4 batch: input $0.35 / output $1.05 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Flash prompt caching: write $0.21 / read $0.025 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Flash batch: input $0.105 / output $0.3 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Nano prompt caching: write $0.105 / read $0.0125 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral 5 Nano batch: input $0.0525 / output $0.15 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20
- Mistral Small 4 batch: input $0.075 / output $0.3 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-20

## DeepSeek
Peak is 01:00 to 04:00 and 06:00 to 10:00 UTC, Monday to Friday, except Chinese public holidays.

- DeepSeek V4.1 Flash, peak hours: input $0.3 / output $1.2 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4.1 Flash, peak hours prompt caching: write $0.3 / read $0.006 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4.1 Flash, off-peak hours: input $0.15 / output $0.6 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4.1 Flash, off-peak hours prompt caching: write $0.15 / read $0.003 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4 Pro, peak hours: input $1.32 / output $3.96 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4 Pro, peak hours prompt caching: write $1.32 / read $0.044 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4 Pro, off-peak hours: input $0.66 / output $1.98 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20
- DeepSeek V4 Pro, off-peak hours prompt caching: write $0.66 / read $0.022 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-20

## Together AI (open-weight models)
Batch has no discount for these models: https://docs.together.ai/docs/inference/batch/overview

- Kimi K3.1 Pro (Together): input $2 / output $10 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- Kimi K3.1 Pro (Together) prompt caching: write $2 / read $0.2 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- DeepSeek V4.1 Flash (Together): input $0.24 / output $0.96 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- DeepSeek V4.1 Flash (Together) prompt caching: write $0.24 / read $0.0048 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- GLM-5.3 Flash (Together): input $0.15 / output $0.5 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- GLM-5.3 Flash (Together) prompt caching: write $0.15 / read $0.03 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- GLM-5.3 (Together): input $1.26 / output $3.96 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
- GLM-5.3 (Together) prompt caching: write $1.26 / read $0.234 per 1M tokens -- https://www.together.ai/pricing -- checked 2026-12-20
