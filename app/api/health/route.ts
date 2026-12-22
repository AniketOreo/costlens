import { connection } from "next/server";
import { database } from "@/lib/database/server";

/** For the uptime monitor. `database` is "off" in a copy of the app that has none, such as CI. */
export async function GET() {
  await connection();
  const db = database();
  const failed = db ? (await db.from("reports").select("id").limit(1)).error !== null : false;
  return Response.json(
    { ok: !failed, database: !db ? "off" : failed ? "down" : "up" },
    { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
