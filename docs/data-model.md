# Data model

The schema is in [20261220000000_init.sql](../supabase/migrations/20261220000000_init.sql). [tests/database](../tests/database/migration.test.ts) runs it on an in-process Postgres (PGlite) and checks its limits and permissions. PGlite uses a single connection, so true parallel load still needs a test on Supabase.

## Relationships

```mermaid
erDiagram
  reports ||--o{ lead_reports : "saved by"
  leads   ||--o{ lead_reports : "saves"
  leads   ||--o{ email_outbox : "receives"
  reports ||--o{ email_outbox : "is about"
  reports |o--o{ events : "has"

  reports {
    uuid id PK
    text public_id UK
    uuid idempotency_key UK
    jsonb input
    jsonb result
    text engine_version
    text catalog_version
    text[] model_ids
    numeric current_monthly_usd
    numeric optimised_monthly_usd
    numeric monthly_savings_usd "calculated"
  }
  leads {
    uuid id PK
    text email UK
    text company
    text role
    text spend_band
  }
  lead_reports {
    uuid lead_id PK
    uuid report_id PK
    text intent PK "save, call, price_alert"
  }
  email_outbox {
    uuid id PK
    uuid lead_id FK
    uuid report_id FK
    text template
    text status
    smallint attempts
  }
  events {
    bigint id PK
    text name
    uuid report_id FK
  }
  llm_daily_spend {
    date day PK
    numeric spend_usd
  }
  llm_calls {
    uuid id PK
    date day
    text status
    numeric cost_usd
  }
  rate_limits {
    text bucket PK
    text key_hash PK
    timestamptz window_start PK
    int hits
  }
```

One person can save many reports, and several people can save the same shared report, so `lead_reports` joins them. `intent` is part of its key because one person may save a report and also ask for a call.

## Design rules

- **Public and private data never share a table.** `reports` has no column that could hold an email or company.
- **Reports are snapshots.** A shared link must show the same numbers next month, so the result is stored with its engine and catalog versions.
- **Workload lines stay in JSON.** They are always read together and never edited. `model_ids` is pulled out so price alerts can find affected reports.
- **Prices live in code, not the database.** Each change is reviewed, tested and visible in git, next to its source link.
- **Money is `numeric`.** The engine works unrounded; rounding happens only on display.

## Functions

| Function | Guarantees |
|---|---|
| `check_rate_limit` | Counts and decides in one step |
| `reserve_llm_budget` | Spend can't pass the cap, even with simultaneous calls |
| `settle_llm_call` | Real cost replaces the reservation once only |
| `save_lead` | Lead, link and email are saved together or not at all. A repeat can't overwrite earlier details |
| `claim_emails` | No email is handed to two senders at once, and the daily quota holds |
| `purge_expired` | Applies the retention periods below |

## Retention

This is the source for the "Is my data stored?" FAQ answer.

| Data | Kept |
|---|---|
| Form contents before sharing | In the visitor's browser only |
| Plain-English description | Never stored by us. It is sent to Anthropic to be processed |
| Reports | Until deletion is requested |
| Leads | Until deletion is requested. Deleting one also removes its links and queued emails |
| LLM cost records | 90 days |
| Events | 180 days |
| Hashed IP addresses | Deleted by the daily job once 2 days old |

## Core types (in code)

```ts
type PriceBand = {
  maxPromptTokens: number | null;        // null = no upper limit
  input: number; output: number;         // USD per 1M tokens
  cacheRead: number | null; cacheWrite: number | null;
  batchInput: number | null; batchOutput: number | null;
};

type CatalogModel = {
  id: string; provider: Provider; name: string;
  size: 'flagship' | 'mid' | 'small';
  recommendable: boolean;                // false for older models users may still be on
  bands: PriceBand[];
  cache: { minTokens: number; ttlMinutes: number; automatic: boolean } | null;
  sourceUrl: string; checkedOn: string;
};

type TierPlacement = {
  modelId: string; task: TaskType;
  tier: 1 | 2 | 3;                       // 1 = frontier
  evidenceUrl: string; judgement: string | null;
};
```

`null` means the provider doesn't publish that price, so the lever is unavailable for that model. It is never treated as zero.
