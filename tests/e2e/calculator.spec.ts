import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** The hand-checked example from ARCHITECTURE.md. */
/** Runs axe once entrances have finished, so text is checked at its final colour, not mid-fade. */
async function accessibilityCheck(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  return new AxeBuilder({ page }).analyze();
}

async function fillFirstWorkload(page: Page) {
  const line = page.getByRole("region", { name: "Workload 1" });
  await line.getByLabel("Model you use today").selectOption({ label: "Claude Opus 5.5" });
  await line.getByLabel("Task", { exact: true }).selectOption({ label: "Chat" });
  await line.getByLabel("Requests a month", { exact: true }).fill("200,000");
  await line.getByLabel("Input tokens each", { exact: true }).fill("3,000");
  await line.getByLabel("Output tokens each", { exact: true }).fill("400");
  await line.getByRole("radio", { name: "Good enough is fine" }).check();
  await line.getByLabel("Input that repeats every time", { exact: true }).fill("60");
  await line.getByLabel("Requests that can wait up to 24 hours", { exact: true }).fill("25");
}
const submit = (page: Page) => page.getByRole("button", { name: "Work out my savings" }).click();
const bill = (page: Page) => page.getByRole("complementary", { name: "Your bill so far" });
const result = (page: Page) => page.getByRole("heading", { name: /You could save/ });

test("a visitor fills in the form and sees what they could save", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await expect(result(page)).toBeHidden();
  await submit(page);
  await expect(result(page)).toBeFocused();
  await expect(page.getByRole("region", { name: /You could save/ })).toContainText("$4,000");
  expect((await accessibilityCheck(page)).violations).toEqual([]);

  // The result follows later edits, so it never sits under different numbers.
  await page.getByLabel("Requests a month", { exact: true }).fill("400,000");
  await expect(page.getByRole("region", { name: /You could save/ })).toContainText("$8,000");
  await page.getByLabel("Requests a month", { exact: true }).fill("");
  await expect(result(page)).toBeHidden();
});

test("the results explain each change and compare the best options", async ({ page }) => {
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await submit(page);
  const results = page.getByRole("region", { name: /You could save/ });
  await expect(results).toContainText("$42,620");

  // Over $1,000 a month, Meterline is offered, with its discount kept apart from the saving.
  await expect(results.getByRole("heading", { name: "Meterline can make these changes" })).toBeVisible();
  await expect(results.getByRole("region", { name: "Where the saving comes from" })).toContainText("84% of the saving");

  const line = results.getByRole("region", { name: "Workload 1: Chat on Claude Opus 5.5" });
  await expect(line).toContainText("GPT-6.1 Terra is rated strong for chat");
  const options = line.getByRole("table", { name: "Best options for workload 1" });
  await expect(options.getByRole("row")).toHaveCount(4);
  await expect(options.getByRole("row").nth(1)).toContainText("GPT-6.1 Terra");
  await expect(options.getByRole("row").nth(1)).toContainText("Lowest bill that meets your quality bar.");

  // Words a founder may not know open a short explanation, and Escape closes it.
  await line.getByRole("button", { name: "rated strong" }).click();
  const note = page.getByRole("note").filter({ hasText: "Quality tier" });
  await expect(note).toBeVisible();
  await expect(note).toContainText("1 is frontier, 2 is strong");
  await page.keyboard.press("Escape");
  await expect(note).toBeHidden();
  expect((await accessibilityCheck(page)).violations).toEqual([]);
});

test("with reduced motion the results appear at once, with their final figures", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await submit(page);
  const results = page.getByRole("region", { name: /You could save/ });
  await expect(results.getByText("$42,620", { exact: true }).first()).toBeVisible();
  const moving = await results.evaluate((element) =>
    element.getAnimations({ subtree: true }).filter((animation) => {
      const frames = (animation.effect as KeyframeEffect).getKeyframes();
      return frames.some((frame) => "translate" in frame || "transform" in frame || "clipPath" in frame);
    }).length,
  );
  expect(moving).toBe(0);
});

test("an efficient setup is told so, with no invented savings", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  const line = page.getByRole("region", { name: "Workload 1" });
  await line.getByLabel("Model you use today").selectOption({ label: "Mistral 5 Nano" });
  await line.getByRole("radio", { name: "Cheapest that works" }).check();
  await line.getByLabel("Input that repeats every time", { exact: true }).fill("0");
  await line.getByLabel("Requests that can wait up to 24 hours", { exact: true }).fill("0");
  await submit(page);

  const results = page.getByRole("region", { name: "Your setup is already efficient" });
  await expect(results).toContainText("None of the changes we checked would make a real difference");
  await expect(results).toContainText("Keep what you have.");
  await expect(results.getByRole("region", { name: "Where the saving comes from" })).toHaveCount(0);
  await expect(results.getByText(/Meterline/)).toHaveCount(0);
});

test("the bill updates while the form is filled in", async ({ page }) => {
  await page.goto("/calculator");
  await expect(bill(page)).toContainText("Needs 6 more answers.");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await expect(bill(page)).toContainText("$4,000");
  await expect(bill(page)).toContainText("$448");
  // A pinned bill is in view without scrolling, on a phone as well as a desktop.
  await expect(bill(page)).toBeInViewport();

  await page.getByRole("button", { name: "1m", exact: true }).click();
  await expect(page.getByLabel("Requests a month", { exact: true })).toHaveValue("1,000,000");
  await expect(bill(page)).toContainText("$20,000");

  const slider = page.getByRole("slider", { name: /Input that repeats/ });
  await slider.fill("80");
  await expect(page.getByLabel("Input that repeats every time", { exact: true })).toHaveValue("80");
  await slider.press("ArrowRight");
  await expect(page.getByLabel("Input that repeats every time", { exact: true })).toHaveValue("81");
});

test("the example and the changes can always be reached", async ({ page }) => {
  for (const width of [320, 900, 1280, 1920]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/calculator");
    const example = page.getByRole("button", { name: "Fill in an example" });
    await expect(example).toBeInViewport();
    await example.click();
    await expect(bill(page)).toContainText("$448");
    await expect(example).toBeVisible();

    // The list starts open beside the form, and closed where it would cover the fields.
    const toggle = bill(page).getByRole("button", { name: /(Show|Hide) changes/ });
    await expect(toggle).toHaveText(width < 1024 ? "Show changes" : "Hide changes");
    await expect(toggle).toBeInViewport();
    const lever = bill(page).getByText("Batch the work that can wait");
    await expect(lever).toBeVisible({ visible: width >= 1024 });
    await toggle.click();
    await expect(lever).toBeVisible({ visible: width < 1024 });
  }
});

test("an example never replaces entries without asking", async ({ page }) => {
  await page.goto("/calculator");
  const requests = page.getByRole("textbox", { name: "Requests a month" });
  await requests.fill("77");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await expect(requests).toHaveValue("77");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await expect(requests).toHaveValue("200,000");
});

test("amounts can be shown in another currency, and the choice is kept", async ({ page }) => {
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Fill in an example" }).click();
  await page.getByLabel("Currency").selectOption("INR");
  // Exact amounts change with the rates, so only the form is checked: ₹3,69,256.
  await expect(bill(page)).toContainText(/Today.*₹\d,\d{2},\d{3}/);
  await submit(page);
  const results = page.getByRole("region", { name: /You could save ₹/ });
  await expect(results.getByRole("link", { name: "European Central Bank rate" })).toBeVisible();
  // Published prices stay in the provider's own currency.
  await expect(page.getByText("$4.00 input, $20.00 output")).toBeVisible();
  expect((await accessibilityCheck(page)).violations).toEqual([]);

  await page.getByRole("link", { name: "CostLens" }).click();
  await expect(page.getByRole("region", { name: "Try an example bill" })).toContainText("₹");
  await page.reload();
  await expect(page.getByLabel("Currency")).toHaveValue("INR");
});

test("a reload keeps every entry, even unfinished ones", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByRole("button", { name: "Add another workload" }).click();
  await page.getByRole("region", { name: "Workload 2" }).getByLabel("Requests a month", { exact: true }).fill("about 5");
  await page.reload();

  const first = page.getByRole("region", { name: "Workload 1" });
  await expect(first.getByLabel("Model you use today")).toHaveValue("claude-opus-5-5");
  await expect(first.getByLabel("Requests a month", { exact: true })).toHaveValue("200,000");
  await expect(first.getByRole("radio", { name: "Good enough is fine" })).toBeChecked();
  await expect(page.getByRole("region", { name: "Workload 2" }).getByLabel("Requests a month", { exact: true })).toHaveValue("about 5");
});

test("missing fields are explained, and the first one gets focus", async ({ page }) => {
  await page.goto("/calculator");
  await submit(page);
  await expect(page.getByText("Fix 6 fields to see your savings.")).toBeVisible();
  const model = page.getByLabel("Model you use today");
  await expect(model).toBeFocused();
  await expect(model).toHaveAccessibleDescription(/Choose the model you use today/);
  expect((await accessibilityCheck(page)).violations).toEqual([]);

  await model.selectOption({ label: "Claude Opus 5.5" });
  await expect(page.getByText("Fix 5 fields to see your savings.")).toBeVisible();
});

test("a bill with little to save is called efficient", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByLabel("Requests a month", { exact: true }).fill("100");
  await submit(page);
  await expect(page.getByRole("heading", { name: "Your setup is already efficient" })).toBeFocused();
});

test("workloads can be added and removed, and the form cleared", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByRole("button", { name: "Add another workload" }).click();
  await expect(page.getByRole("heading", { name: "Workload 2" })).toBeFocused();
  // The finished one folds away to make room, and says what it costs.
  const first = page.getByRole("region", { name: "Workload 1" });
  await expect(first).toContainText("$4,000 a month today, and it could be $448.");
  await expect(first.getByLabel("Task", { exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Edit workload 1" }).click();
  await expect(first.getByLabel("Task", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove workload 1" }).click();
  await expect(page.getByRole("heading", { name: "Workload 1" })).toBeFocused();
  await expect(page.getByLabel("Requests a month", { exact: true })).toHaveValue("");

  await page.getByLabel("Requests a month", { exact: true }).fill("10");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByLabel("Requests a month", { exact: true })).toHaveValue("");
});
