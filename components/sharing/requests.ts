import type { LeadRequest, SavedReport, Workload } from "@/lib/contracts";

const OFFLINE = "We couldn’t reach the server. Check your connection and try again.";

/** Its message is written for the visitor. */
export class RequestError extends Error {
  constructor(message: string, readonly code?: string, readonly aboutEmail = false) {
    super(message);
  }
}

async function post(path: string, body: unknown, headers: Record<string, string> = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  } catch {
    throw new RequestError(OFFLINE);
  }
  const answer = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string; fields?: { email?: string } };
  } | null;
  if (!response.ok || !answer) {
    const { code, message, fields } = answer?.error ?? {};
    throw new RequestError(message ?? OFFLINE, code, !!fields?.email);
  }
  return answer;
}

/** By workload, so the link, the email and the call all use one saved report, and a retry can't make a second. */
const saves = new Map<string, { key: string; saved?: Promise<SavedReport> }>();

export function saveReport(workload: Workload): Promise<SavedReport> {
  const id = JSON.stringify(workload);
  const save = saves.get(id) ?? { key: crypto.randomUUID() };
  saves.set(id, save);
  const send = () => post("/api/v1/reports", { workload }, { "Idempotency-Key": save.key }) as Promise<SavedReport>;
  save.saved ??= send()
    .catch((error: RequestError) => {
      if (error.code !== "IDEMPOTENCY_CONFLICT") throw error;
      save.key = crypto.randomUUID();
      return send();
    })
    .catch((error) => {
      save.saved = undefined;
      throw error;
    });
  return save.saved;
}

export const sendLead = (lead: LeadRequest) => post("/api/v1/leads", lead);
