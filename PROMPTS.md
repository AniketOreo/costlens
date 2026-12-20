# Prompts

The LLM does one job: turning a plain-English description into workload lines. It never calculates costs or recommends models.

## Output schema

Defined and validated in [lib/intake/schema.ts](lib/intake/schema.ts). Every value can be empty and is marked `stated`, `inferred` or `missing`, so the model has no reason to invent a number.

## Prompt

TODO: the full prompt, when the intake is built.

## Why it is written this way

TODO

## What didn't work

TODO: real attempts only, with the input that broke each one.
