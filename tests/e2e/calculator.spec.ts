import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** The hand-checked example from ARCHITECTURE.md. */
async function fillFirstWorkload(page: Page) {
  const line = page.getByRole("region", { name: "Workload 1" });
  await line.getByLabel("Model you use today").selectOption({ label: "Claude Opus 5.5" });
  await line.getByLabel("Task", { exact: true }).selectOption({ label: "Chat" });
  await line.getByLabel("Requests a month").fill("200,000");
  await line.getByLabel("Input tokens each").fill("3,000");
  await line.getByLabel("Output tokens each").fill("400");
  await line.getByRole("radio", { name: "Good enough is fine" }).check();
  await line.getByLabel("Input that repeats every time").fill("60");
  await line.getByLabel("Requests that can wait").fill("25");
}
const submit = (page: Page) => page.getByRole("button", { name: "Work out my savings" }).click();
const result = (page: Page) => page.getByRole("heading", { name: /You could save/ });

test("a visitor fills in the form and sees what they could save", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await expect(result(page)).toBeHidden();
  await submit(page);
  await expect(result(page)).toBeFocused();
  await expect(page.getByRole("region", { name: /You could save/ })).toContainText("$4,000");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByLabel("Requests a month").fill("5");
  await expect(result(page)).toBeHidden();
});

test("a reload keeps every entry, even unfinished ones", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByRole("button", { name: "Add another workload" }).click();
  await page.getByRole("region", { name: "Workload 2" }).getByLabel("Requests a month").fill("about 5");
  await page.reload();

  const first = page.getByRole("region", { name: "Workload 1" });
  await expect(first.getByLabel("Model you use today")).toHaveValue("claude-opus-5-5");
  await expect(first.getByLabel("Requests a month")).toHaveValue("200,000");
  await expect(first.getByRole("radio", { name: "Good enough is fine" })).toBeChecked();
  await expect(page.getByRole("region", { name: "Workload 2" }).getByLabel("Requests a month")).toHaveValue("about 5");
});

test("missing fields are explained, and the first one gets focus", async ({ page }) => {
  await page.goto("/calculator");
  await submit(page);
  await expect(page.getByText("Fix 6 fields to see your savings.")).toBeVisible();
  const model = page.getByLabel("Model you use today");
  await expect(model).toBeFocused();
  await expect(model).toHaveAccessibleDescription(/Choose the model you use today/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await model.selectOption({ label: "Claude Opus 5.5" });
  await expect(page.getByText("Fix 5 fields to see your savings.")).toBeVisible();
});

test("a bill with little to save is called efficient", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByLabel("Requests a month").fill("100");
  await submit(page);
  await expect(page.getByRole("heading", { name: "Your setup is already efficient" })).toBeFocused();
});

test("workloads can be added and removed, and the form cleared", async ({ page }) => {
  await page.goto("/calculator");
  await fillFirstWorkload(page);
  await page.getByRole("button", { name: "Add another workload" }).click();
  await expect(page.getByRole("heading", { name: "Workload 2" })).toBeFocused();
  await page.getByRole("button", { name: "Remove workload 1" }).click();
  await expect(page.getByRole("heading", { name: "Workload 1" })).toBeFocused();
  await expect(page.getByLabel("Requests a month")).toHaveValue("");

  await page.getByLabel("Requests a month").fill("10");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByLabel("Requests a month")).toHaveValue("");
});
