import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { PublicId } from "@/lib/contracts";
import { DatabaseError } from "@/lib/database/rpc";
import { database } from "@/lib/database/server";
import type { StoredResult } from "./server-handler";
import { EXAMPLE_REPORT_ID, type SharedReport } from "./shared-report";
import { exampleReport } from "./view";

type Row = { result: StoredResult; catalog_version: string; created_at: string };

/**
 * One saved report, or null if there is none. A report never changes, so it is
 * cached for as long as possible. An outage throws, so it can't be cached as "not found".
 */
export async function findReport(publicId: string): Promise<SharedReport | null> {
  "use cache";
  cacheTag(`report:${publicId}`);
  if (publicId === EXAMPLE_REPORT_ID) {
    cacheLife("max");
    return exampleReport();
  }
  const db = database();
  if (!db || !PublicId.safeParse(publicId).success) {
    cacheLife("hours");
    return null;
  }
  const { data, error } = await db
    .from("reports")
    .select("result, catalog_version, created_at")
    .eq("public_id", publicId)
    .maybeSingle<Row>();
  if (error) throw new DatabaseError("find report", error.code);
  if (!data) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("max");
  const { catalog, ...report } = data.result;
  return { publicId, report, catalog, savedOn: data.created_at, pricesCheckedOn: data.catalog_version };
}
