import { handleIntake } from "@/lib/intake/server-handler";
import { intakeDeps } from "@/lib/intake/server";

/** Plain English to a draft workload. Contract in docs/api.md. */
export async function POST(request: Request) {
  return handleIntake(request, intakeDeps());
}
