import { handleLead } from "@/lib/leads/server-handler";
import { leadDeps } from "@/lib/leads/server";

/** Email a report, ask for a call, or hear about price changes. Contract in docs/api.md. */
export async function POST(request: Request) {
  return handleLead(request, leadDeps());
}
