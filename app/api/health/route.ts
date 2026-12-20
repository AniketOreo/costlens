import { connection } from "next/server";

/** For the uptime monitor. Gains a database check once storage is connected. */
export async function GET() {
  await connection();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
