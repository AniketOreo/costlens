import { randomBytes } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { guardPost, storageUnavailable, type GuardDeps } from "@/lib/api/guard";
import { errorResponse, jsonResponse } from "@/lib/api/http";
import type { RateLimiter } from "@/lib/api/rate-limit";
import { ReportRequest, Workload, type SavedReport } from "@/lib/contracts";
import { calculateReport, ENGINE_VERSION, UnknownModelError } from "@/lib/engine/calculate";
import type { CostReport } from "@/lib/engine/types";
import { pricesCheckedOn } from "@/lib/pricing/checked-on";
import type { Catalog } from "@/lib/pricing/types";
import { catalogFor } from "./view";

/** Per visitor. Described in docs/api.md. */
export const REPORT_LIMITS = [{ bucket: "reports:hour", limit: 20, windowSeconds: 3_600 }] as const;

/** The database column holds amounts below this. */
const LARGEST_BILL_USD = 1e10;

/** The report and the prices behind it, so a later price change can't alter what an old link says. */
export type StoredResult = CostReport & { catalog: Catalog };

/** One row of `reports`. There is nowhere to put an email or a company. */
export type ReportRow = {
  public_id: string;
  idempotency_key: string;
  input: Workload;
  result: StoredResult;
  engine_version: string;
  catalog_version: string;
  model_ids: string[];
  current_monthly_usd: number;
  optimised_monthly_usd: number;
};

export type StoredReport = Pick<ReportRow, "public_id" | "input" | "current_monthly_usd" | "optimised_monthly_usd">;

export type ReportStore = RateLimiter & {
  /** False if this idempotency key was already used. */
  insert(row: ReportRow): Promise<boolean>;
  findByKey(idempotencyKey: string): Promise<StoredReport | null>;
};

export type ReportDeps = GuardDeps<ReportStore> & { catalog: Catalog; siteOrigin: string | null };

export const newPublicId = () => randomBytes(12).toString("base64url");

const toMoneyColumn = (usd: number) => Math.round(usd * 10_000) / 10_000;

export function reportRow(workload: Workload, catalog: Catalog, idempotencyKey: string): ReportRow {
  const result = calculateReport(workload, catalog);
  const snapshot = catalogFor(result, catalog);
  return {
    public_id: newPublicId(),
    idempotency_key: idempotencyKey,
    input: workload,
    result: { ...result, catalog: snapshot },
    engine_version: ENGINE_VERSION,
    catalog_version: pricesCheckedOn(catalog),
    model_ids: snapshot.models.map((model) => model.id),
    current_monthly_usd: toMoneyColumn(result.monthlyCostToday),
    optimised_monthly_usd: toMoneyColumn(result.monthlyCostAfter),
  };
}

/** Recalculates the workload and stores the result, so a report's figures are always the server's. */
export async function handleReport(request: Request, deps: ReportDeps): Promise<Response> {
  const requestId = crypto.randomUUID();
  const log = (event: Record<string, unknown>) => deps.log?.({ route: "reports", requestId, ...event });
  const invalid = (message: string) => errorResponse(400, "INVALID_INPUT", message, requestId);

  const guarded = await guardPost(request, { ...deps, log }, REPORT_LIMITS, requestId);
  if (!guarded.ok) return guarded.response;
  const { store } = guarded;

  const key = z.uuid().safeParse(request.headers.get("idempotency-key"));
  if (!key.success) return invalid("Send an Idempotency-Key header with a UUID.");
  const parsed = ReportRequest.safeParse(guarded.body);
  if (!parsed.success) return invalid("Check the workloads and try again.");

  let row: ReportRow;
  try {
    row = reportRow(parsed.data.workload, deps.catalog, key.data);
  } catch (error) {
    if (error instanceof UnknownModelError) return invalid("One of these models isn’t in our price list.");
    throw error;
  }
  if (row.current_monthly_usd >= LARGEST_BILL_USD) return invalid("That bill is too large to save. Check the numbers.");

  const saved = (report: StoredReport, status: 200 | 201) => {
    log({ outcome: status === 201 ? "created" : "repeated" });
    const body: SavedReport = {
      publicId: report.public_id,
      url: `${deps.siteOrigin ?? new URL(request.url).origin}/report/${report.public_id}`,
      currentMonthlyUsd: report.current_monthly_usd,
      optimisedMonthlyUsd: report.optimised_monthly_usd,
    };
    return jsonResponse(body, status, requestId);
  };

  try {
    if (await store.insert(row)) return saved(row, 201);
    const earlier = await store.findByKey(key.data);
    if (!earlier) throw new Error("idempotency key taken, but no report has it");
    const sameWorkload = isDeepStrictEqual(Workload.safeParse(earlier.input).data, parsed.data.workload);
    if (sameWorkload) return saved(earlier, 200);
    log({ outcome: "conflict" });
    return errorResponse(409, "IDEMPOTENCY_CONFLICT", "This was already saved with different workloads.", requestId);
  } catch (error) {
    log({ outcome: "unavailable", reason: (error as Error).message });
    return storageUnavailable(requestId);
  }
}
