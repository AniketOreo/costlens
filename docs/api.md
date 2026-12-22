# API contracts

JSON over HTTPS under `/api/v1`. No login. The workload schemas live in [lib/contracts.ts](../lib/contracts.ts) and the intake ones in [lib/intake/schema.ts](../lib/intake/schema.ts). The report and lead schemas are in `lib/contracts.ts` too. `POST /api/v1/events` isn't built: funnel events were first in the cut order.

## Communication patterns

| Pattern | Used for |
|---|---|
| Browser only | Calculating results. No request |
| Request and response | Intake, saving reports, leads |
| After the response | Sending email (Next.js `after()`), so visitors don't wait for it |
| Daily job | Retrying email, deleting expired data, keeping the database awake |
| Server-rendered pages | `/report/:id` reads the database directly, so it needs no public read endpoint |

## Endpoints

| Method and path | Purpose | Success | Limit per IP |
|---|---|---|---|
| `POST /api/v1/intake` | Description to draft lines | `200` | 5 per 10 min, 20 per day |
| `POST /api/v1/reports` | Recalculate and store a report | `201`, or `200` if repeated | 20 per hour |
| `POST /api/v1/leads` | Save by email, ask for a call, or price alerts | `202` | 5 per hour, and 3 per day per email |
| `POST /api/v1/events` (not built) | Funnel metrics | `204` | 60 per min |
| `GET /api/health` | Uptime check, including the database | `200` or `503` | Firewall only |
| `GET /api/cron/daily` | Daily job | `200` | Needs `CRON_SECRET` |
| `GET /report/:publicId` | Public report page | `200` or `404` | Cached |
| `GET /report/:publicId/opengraph-image` | Share image, 1200×630 | `200` | Cached |

## Schemas

```ts
import { z } from 'zod';

export const TaskType = z.enum([
  'chat', 'classification_extraction', 'summarisation',
  'code_generation', 'rag_qa', 'agentic',
]);
export const Quality = z.enum(['frontier', 'good_enough', 'cheapest']);
const share = z.number().min(0).max(1);

export const WorkloadLine = z.strictObject({
  modelId: z.string().max(80),            // also checked against the catalog; implies the provider
  requestsPerMonth: z.int().min(1).max(1_000_000_000),
  avgInputTokens: z.int().min(1).max(1_000_000),
  avgOutputTokens: z.int().min(1).max(128_000),
  taskType: TaskType,
  quality: Quality,
  repeatedPrefixShare: share,
  delayTolerantShare: share,
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
});
export const Workload = z.strictObject({ lines: z.array(WorkloadLine).min(1).max(10) });

// What the LLM returns. Every value may be null: unknown is better than invented.
const field = <T extends z.ZodType>(value: T) =>
  z.strictObject({ value: value.nullable(), source: z.enum(['stated', 'inferred', 'missing']) });

export const IntakeDraft = z.strictObject({
  lines: z.array(z.strictObject({
    modelId: field(z.string()),
    modelMention: z.string().nullable(),  // the visitor's words, e.g. "GPT-4-class"
    requestsPerMonth: field(z.number()),
    avgInputTokens: field(z.number()),
    avgOutputTokens: field(z.number()),
    taskType: field(TaskType),
    quality: field(Quality),
    repeatedPrefixShare: field(z.number()),
    delayTolerantShare: field(z.number()),
  })),
});

export const IntakeRequest = z.strictObject({ description: z.string().trim().min(10).max(2000) });
export const ReportRequest = z.strictObject({ workload: Workload });
export const LeadRequest = z.strictObject({
  publicId: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
  email: z.email().max(254),
  intent: z.enum(['save', 'call', 'price_alert']),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(80).optional(),
  spendBand: z.enum(['under_100', '100_1k', '1k_10k', '10k_50k', 'over_50k']).optional(),
  website: z.string().max(200).optional(), // hidden trap: a filled value is accepted, then dropped
});
export const EventRequest = z.strictObject({
  name: z.enum(['calculation_completed', 'intake_accepted', 'share_clicked',
                'report_cta_clicked', 'call_clicked']),
  publicId: z.string().regex(/^[A-Za-z0-9_-]{16}$/).optional(),
});
```

After `IntakeDraft` passes, a second check sets any out-of-range number, unknown model, or mismatch between `value` and `source` to `missing`. One bad field doesn't discard a good draft. An empty `lines` list counts as failure.

## Responses

```jsonc
// POST /api/v1/intake → 200
{ "draft": { "lines": [ /* IntakeDraft lines */ ] } }

// POST /api/v1/reports (header Idempotency-Key: <uuid>) → 201
{ "publicId": "V1StGXR8_Z5jdHi6", "url": "https://…/report/V1StGXR8_Z5jdHi6",
  "currentMonthlyUsd": 4000, "optimisedMonthlyUsd": 448.33 }

// POST /api/v1/leads → 202, the same whether or not the email is already known
{ "status": "accepted" }

// GET /api/health → 200, or 503 when the database is "down". "off" means none is configured
{ "ok": true, "database": "up" }
```

`/report/example` is a fixed sample report that needs no database.

The server's totals are final. If prices changed while the page was open, the visitor sees the server's numbers.

## Errors

```json
{ "error": { "code": "RATE_LIMITED", "message": "Too many tries. Please wait 7 minutes.", "requestId": "…" } }
```

| Status | Code | The page does |
|---|---|---|
| 400 | `INVALID_INPUT` (with `fields`) | Shows the message beside each field |
| 403 | `BAD_ORIGIN` | Shows a generic error |
| 404 | `REPORT_NOT_FOUND` | Offers to start a new report |
| 409 | `IDEMPOTENCY_CONFLICT` (same key, different workload) | Retries with a new key |
| 413 | `TOO_LARGE` (body over 32 KB) | Asks for shorter input |
| 429 | `RATE_LIMITED` (with `Retry-After`) | Says how long to wait. The manual form still works |
| 502 | `AI_INVALID_OUTPUT` | Opens the manual form, keeps the text |
| 503 | `AI_UNAVAILABLE` (cap reached, timeout, outage, no key, or a country where the free tier isn't allowed) | Opens the manual form, keeps the text |
| 503 | `STORAGE_UNAVAILABLE` | Keeps the results on screen and offers a retry |

Messages never include provider errors or database text. The full cause is logged under `requestId`, without the description or email.

## Rules for every POST

1. Check the `Origin` header, content type and body size.
2. Check the rate limit. The LLM endpoint refuses if the check itself fails.
3. Validate with Zod. Unknown fields are rejected.
4. Do the work, then return the shared format with `X-Request-Id` and `Cache-Control: no-store`.

Adding optional fields is allowed within `v1`. Removing or changing one needs `v2`.
