import { isCronRequest } from "@/lib/api/cron";
import { logEvent } from "@/lib/api/server-env";
import { callFunction } from "@/lib/database/rpc";
import { database } from "@/lib/database/server";
import { sendDeps } from "@/lib/leads/server";
import { sendQueued } from "@/lib/leads/server-send";

export const maxDuration = 60;

/** At most 8 seconds each, so a batch fits in the time above on a bad day. */
const BATCH = 7;
const MAX_BATCHES = 10;
const STOP_STARTING_AFTER_MS = 3_000;

/** Runs daily from vercel.json: deletes what has expired and retries unsent email. It also keeps the database awake. */
export async function GET(request: Request) {
  if (!isCronRequest(request, process.env.CRON_SECRET)) return new Response(null, { status: 401 });
  const headers = { "Cache-Control": "no-store" };
  const db = database();
  if (!db) return Response.json({ ok: false }, { status: 503, headers });

  try {
    await callFunction(db, "purge_expired");
    const deps = sendDeps();
    const started = Date.now();
    let sent = 0;
    for (let batch = 0; deps && batch < MAX_BATCHES && Date.now() - started < STOP_STARTING_AFTER_MS; batch++) {
      const result = await sendQueued(deps, { batch: BATCH });
      sent += result.sent;
      // A failure goes back in the queue, so carrying on would try it again at once.
      if (result.claimed < BATCH || result.sent < result.claimed) break;
    }
    logEvent({ route: "cron", outcome: "ok", sent });
    return Response.json({ ok: true, sent }, { headers });
  } catch (error) {
    logEvent({ route: "cron", outcome: "failed", reason: (error as Error).message });
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
