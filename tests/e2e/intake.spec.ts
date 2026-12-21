import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The endpoint is mocked in the browser, so these runs need no API key and spend nothing.
// The endpoint itself is covered by tests/intake/handler.test.ts.

const DESCRIPTION = "About 50,000 support chats a month on GPT-5.5. Each sends our 1,500-word help guide.";
const missing = { value: null, source: "missing" };
const draft = {
  lines: [
    {
      modelId: { value: "gpt-5.5", source: "stated" },
      modelMention: "GPT-5.5",
      requestsPerMonth: { value: 50_000, source: "stated" },
      avgInputTokens: { value: 2_000, source: "inferred" },
      avgOutputTokens: missing,
      taskType: { value: "chat", source: "stated" },
      quality: missing,
      repeatedPrefixShare: missing,
      delayTolerantShare: missing,
    },
  ],
};

test("a description fills in the form, which the visitor then checks", async ({ page }) => {
  let sent: unknown;
  await page.route("**/api/v1/intake", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { draft } });
  });
  await page.goto("/calculator");
  await page.getByLabel("Describe your setup").fill(DESCRIPTION);
  await page.getByRole("button", { name: "Fill in the form" }).click();

  expect(sent).toEqual({ description: DESCRIPTION });
  const status = page.getByRole("status").filter({ hasText: "Filled in 1 workload" });
  await expect(status).toContainText("estimated input tokens");
  await expect(status).toContainText("still needed: quality, output tokens");

  const line = page.getByRole("region", { name: "Workload 1" });
  await expect(line.getByLabel("Model you use today")).toHaveValue("gpt-5.5");
  await expect(line.getByLabel("Requests a month", { exact: true })).toHaveValue("50,000");
  await expect(line.getByLabel("Input tokens each", { exact: true })).toHaveValue("2,000");
  await expect(line.getByLabel("Output tokens each", { exact: true })).toHaveValue("");

  // Nothing is worked out until the visitor fills the gaps and asks.
  await expect(page.getByRole("heading", { name: /You could save/ })).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("when the AI is unavailable, the text is kept and the form still works", async ({ page }) => {
  await page.route("**/api/v1/intake", (route) =>
    route.fulfill({
      status: 503,
      json: { error: { code: "AI_UNAVAILABLE", message: "The AI is unavailable right now. Fill in the form below instead. Your text is kept.", requestId: "x" } },
    }),
  );
  await page.goto("/calculator");
  await page.getByLabel("Describe your setup").fill(DESCRIPTION);
  await page.getByRole("button", { name: "Fill in the form" }).click();

  await expect(page.getByText("The AI is unavailable right now.")).toBeVisible();
  await expect(page.getByLabel("Describe your setup")).toHaveValue(DESCRIPTION);
  await expect(page.getByRole("region", { name: "Workload 1" }).getByLabel("Model you use today")).toHaveValue("");
});

test("filling from a description asks before replacing entries", async ({ page }) => {
  await page.route("**/api/v1/intake", (route) => route.fulfill({ json: { draft } }));
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await page.getByLabel("Describe your setup").fill(DESCRIPTION);

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Fill in the form" }).click();
  await expect(page.getByLabel("Model you use today")).toHaveValue("claude-opus-5-5");
});
