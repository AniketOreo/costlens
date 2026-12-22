# Prompts

The LLM does one job: turning a plain-English description into workload lines. It never calculates costs or recommends models.

## Output schema

Defined and validated in [lib/intake/schema.ts](lib/intake/schema.ts). Every value can be empty and is marked `stated`, `inferred` or `missing`, so the model has no reason to invent a number.

## Prompt

TODO: the full prompt, when the intake is built.

## Why it is written this way

TODO

## What didn't work

Found on 22 December 2026 with real calls to Gemini 3.5 Flash-Lite:

| Input | What went wrong | Change |
|---|---|---|
| "...and a nightly job that tags 200k tickets" (the brief's example) | "Can wait up to 24 hours" was left blank, so the overnight discount would have been missed | The prompt now says a nightly, overnight or scheduled job can wait |
| The same sentence | 200,000 a month was marked `stated`, although it could mean 200,000 a night, so the visitor wasn't asked to check it | A count with no period is now marked `inferred` |
| "Every question carries the same 3,000 word handbook, plus a short question" | The repeated share was 0.95 on one run and blank on the next. After the first fix it was 0.75, because words were divided by tokens | The prompt now says to turn the words into tokens first, with a worked example. It still gave 0.75 in 2 of 6 runs. That is too low rather than too high, and the page says it was estimated |
