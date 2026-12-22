import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a visitor can get from the landing page to the calculator", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Work out my savings" }).click();
  await expect(page).toHaveURL("/calculator");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the example bill reacts, and its numbers open in the calculator", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("region", { name: "Try an example bill" });
  await expect(demo).toContainText("$4,000");
  await demo.getByLabel("A support chat on").selectOption({ label: "Claude Fable 5.2" });
  await expect(demo).toContainText("$8,000");
  await demo.getByRole("slider", { name: "Requests a month" }).press("ArrowRight");
  await expect(demo).toContainText("$20,000");
  await demo.getByRole("slider", { name: "Prompt that repeats" }).fill("0");
  await expect(demo).toContainText("0% repeats");

  await demo.getByRole("button", { name: "Open these numbers in the calculator" }).click();
  await expect(page).toHaveURL("/calculator");
  await expect(page.getByRole("textbox", { name: "Requests a month" })).toHaveValue("500,000");
  await expect(page.getByRole("complementary", { name: "Your bill so far" })).toContainText("$20,000");
});

for (const path of ["/", "/calculator"]) {
  test(`${path} fits the screen and passes accessibility checks`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("the health check responds and security headers are set", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ ok: true, database: "off" });
  expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response.headers()["x-powered-by"]).toBeUndefined();
});
