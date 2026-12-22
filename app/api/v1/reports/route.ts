import { handleReport } from "@/lib/reports/server-handler";
import { reportDeps } from "@/lib/reports/server";

/** Stores a report under a public address. Contract in docs/api.md. */
export async function POST(request: Request) {
  return handleReport(request, reportDeps());
}
