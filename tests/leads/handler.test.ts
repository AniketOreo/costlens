import { describe, expect, it, vi } from "vitest";
import { handleLead, type LeadDeps, type LeadStore } from "@/lib/leads/server-handler";

const SITE = "http://localhost:3000";
const lead = { publicId: "abcdefghijklmnop", email: "Founder@Example.com", intent: "save" };

function setup(deps: Partial<LeadDeps> = {}) {
  const store = {
    checkRateLimit: vi.fn<LeadStore["checkRateLimit"]>(async () => ({ allowed: true, retryAfterSeconds: 1 })),
    saveLead: vi.fn<LeadStore["saveLead"]>(async () => ({ found: true, emailId: "email-1" })),
  };
  const sendLater = vi.fn();
  const log = vi.fn();
  const all = { store, hashKey: (value: string) => `hash-of-${value}`, allowedOrigins: [], sendLater, log, ...deps };
  const send = (body: unknown = lead, headers: Record<string, string> = {}) =>
    handleLead(
      new Request(`${SITE}/api/v1/leads`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: SITE, "x-forwarded-for": "203.0.113.7", ...headers },
        body: JSON.stringify(body),
      }),
      all,
    );
  return { store, sendLater, log, send };
}

describe("POST /api/v1/leads", () => {
  it("saves the lead and sends its email after the response", async () => {
    const { send, store, sendLater } = setup();
    const response = await send({ ...lead, intent: "call", company: " Acme ", spendBand: "1k_10k" });
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ status: "accepted" });
    expect(store.saveLead).toHaveBeenCalledWith({ ...lead, intent: "call", company: "Acme", spendBand: "1k_10k" });
    expect(sendLater).toHaveBeenCalledWith("email-1");
  });

  it("answers the same for an address it already has, and sends nothing twice", async () => {
    const { send, store, sendLater } = setup();
    store.saveLead.mockResolvedValue({ found: true, emailId: null });
    const response = await send();
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ status: "accepted" });
    expect(sendLater).not.toHaveBeenCalled();
  });

  it("limits each visitor and each address, ignoring capitals", async () => {
    const { send, store, sendLater } = setup();
    await send();
    expect(store.checkRateLimit).toHaveBeenCalledWith("leads:hour", "hash-of-203.0.113.7", 5, 3_600);
    expect(store.checkRateLimit).toHaveBeenCalledWith("leads:email:day", "hash-of-founder@example.com", 3, 86_400);

    sendLater.mockClear();
    store.saveLead.mockClear();
    store.checkRateLimit.mockImplementation(async (bucket) => ({ allowed: bucket !== "leads:email:day", retryAfterSeconds: 7_200 }));
    const response = await send();
    expect(response.status).toBe(429);
    expect(await response.text()).toContain("Please wait 2 hours");
    expect(store.saveLead).not.toHaveBeenCalled();
    expect(sendLater).not.toHaveBeenCalled();
  });

  it("thanks a bot that fills in the hidden field, and saves nothing", async () => {
    const { send, store } = setup();
    expect((await send({ ...lead, website: "https://spam.example" })).status).toBe(202);
    expect(store.saveLead).not.toHaveBeenCalled();
  });

  it("points at the email field when the address is wrong", async () => {
    const { send } = setup();
    const response = await send({ ...lead, email: "founder" });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_INPUT", fields: { email: expect.any(String) } } });
  });

  it("reports a missing report, and a database it can't reach", async () => {
    const { send, store } = setup();
    store.saveLead.mockResolvedValue({ found: false });
    expect((await send()).status).toBe(404);
    store.saveLead.mockRejectedValue(new Error("save_lead: 57P01"));
    expect((await send()).status).toBe(503);
    expect((await setup({ store: null }).send()).status).toBe(503);
  });

  it("never logs the address or the company", async () => {
    const { send, store, log } = setup();
    await send({ ...lead, company: "Acme" });
    store.saveLead.mockRejectedValue(new Error("save_lead: 23514"));
    await send({ ...lead, company: "Acme" });
    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/founder|acme/i);
  });
});
