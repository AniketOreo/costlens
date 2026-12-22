import { handleIntake } from "@/lib/intake/server-handler";
import { intakeDeps } from "@/lib/intake/server";

/** Longer than the wait for Google, so a slow reply still gets our own message. */
export const maxDuration = 30;

/** Plain English to a draft workload. Contract in docs/api.md. */
export async function POST(request: Request) {
  return handleIntake(request, intakeDeps());
}
