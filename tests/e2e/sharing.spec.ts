import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Saving is mocked in the browser, so these runs need no database and send no email. The endpoints are
// covered by tests/reports and tests/leads. The example report and its image are real.

const saved = {
  publicId: "Xk3v9QpLw2Zt7RbN",
  url: "http://localhost:3100/report/Xk3v9QpLw2Zt7RbN",
  currentMonthlyUsd: 4000,
  optimisedMonthlyUsd: 448.33,
};
const unavailable = {
  status: 503,
  json: { error: { code: "STORAGE_UNAVAILABLE", message: "We can’t save reports right now.", requestId: "x" } },
};

async function openResults(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await page.getByRole("button", { name: "Work out my savings" }).click();
  await expect(page.getByRole("heading", { name: /You could save/ })).toBeVisible();
}

test("a visitor saves a report once, then shares it, emails it and asks for a call", async ({ page }) => {
  const keys: (string | undefined)[] = [];
  const leads: unknown[] = [];
  await page.route("**/api/v1/reports", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    expect(Object.keys(route.request().postDataJSON())).toEqual(["workload"]);
    await route.fulfill({ status: 201, json: saved });
  });
  await page.route("**/api/v1/leads", async (route) => {
    leads.push(route.request().postDataJSON());
    await route.fulfill({ status: 202, json: { status: "accepted" } });
  });
  await openResults(page);
  // Nothing is saved until the visitor asks for it.
  expect(keys).toEqual([]);

  await page.getByRole("button", { name: "Get a link to share" }).click();
  await expect(page.getByLabel("Link to this report")).toHaveValue(saved.url);
  await expect(page.getByRole("button", { name: "Copy link" })).toBeFocused();

  await page.getByRole("button", { name: "Email it to me" }).click();
  const email = page.getByLabel("Email address").first();
  await email.fill("founder");
  await page.getByRole("button", { name: "Send it" }).click();
  await expect(page.getByText("Enter an email address like")).toBeVisible();
  await expect(email).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await email.fill("founder@example.com");
  await page.getByLabel("Total LLM spend a month").first().selectOption({ label: "$1,000 to $10,000" });
  await page.getByRole("button", { name: "Send it" }).click();
  await expect(page.getByText("Your report is on its way to founder@example.com")).toBeVisible();

  await page.getByLabel("Email address").fill("founder@example.com");
  await page.getByLabel("Company").fill("Acme");
  await page.getByRole("button", { name: "Ask for a call" }).click();
  await expect(page.getByText("We’ll write to founder@example.com to find a time")).toBeVisible();

  expect(keys).toHaveLength(1);
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(leads).toEqual([
    { publicId: saved.publicId, email: "founder@example.com", intent: "save", spendBand: "1k_10k" },
    { publicId: saved.publicId, email: "founder@example.com", intent: "call", company: "Acme" },
  ]);
});

test("a low bill is told so honestly and offered price alerts", async ({ page }) => {
  let lead: unknown;
  await page.route("**/api/v1/reports", (route) => route.fulfill({ status: 201, json: saved }));
  await page.route("**/api/v1/leads", async (route) => {
    lead = route.request().postDataJSON();
    await route.fulfill({ status: 202, json: { status: "accepted" } });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await page.getByRole("textbox", { name: "Requests a month" }).fill("100");
  await page.getByRole("button", { name: "Work out my savings" }).click();
  await expect(page.getByRole("heading", { name: "Your setup is already efficient" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Meterline can make these changes" })).toBeHidden();

  await page.getByRole("button", { name: "Tell me if prices change" }).click();
  await page.getByLabel("Email address").fill("founder@example.com");
  await page.getByRole("button", { name: "Tell me", exact: true }).click();
  await expect(page.getByText("We’ll write to founder@example.com if a price change")).toBeVisible();
  expect(lead).toEqual({ publicId: saved.publicId, email: "founder@example.com", intent: "price_alert" });
});

test("when saving fails, the results stay and a retry reuses the key", async ({ page }) => {
  const keys: (string | undefined)[] = [];
  await page.route("**/api/v1/reports", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    await route.fulfill(keys.length === 1 ? unavailable : { status: 201, json: saved });
  });
  await openResults(page);
  await page.getByRole("button", { name: "Get a link to share" }).click();
  await expect(page.getByText("We can’t save reports right now.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /You could save/ })).toBeVisible();

  await page.getByRole("button", { name: "Get a link to share" }).click();
  await expect(page.getByLabel("Link to this report")).toHaveValue(saved.url);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

test("a public report explains itself, stays out of search engines and has a preview image", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/report/example");
  await expect(page.getByRole("heading", { level: 1, name: "This bill could drop by $3,552 a month" })).toBeVisible();
  await expect(page.getByText("200,000 requests a month")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const response = await request.get(new URL(image!).pathname);
  expect(response.headers()["content-type"]).toBe("image/png");
  expect((await response.body()).length).toBeGreaterThan(10_000);

  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "Work out your own savings" }).click();
  await expect(page).toHaveURL("/calculator");
});

test("a report that doesn't exist is a real 404 with a way on", async ({ page }) => {
  const response = await page.goto("/report/zzzzzzzzzzzzzzzz");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We can’t find that report" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a new report" })).toBeVisible();
});

test("without a database, saving says it is unavailable, and strangers can't run the daily job", async ({ page, request }) => {
  await openResults(page);
  await page.getByRole("button", { name: "Get a link to share" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saving isn’t working right now." })).toBeVisible();
  await expect(page.getByRole("heading", { name: /You could save/ })).toBeVisible();
  // Requests that don't come from our own pages are refused.
  expect((await request.post("/api/v1/reports", { data: {} })).status()).toBe(403);
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
});
