import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/**
 * Runs axe once entrances have finished, so text is checked at its final colour, not mid-fade.
 * Always use this instead of calling axe directly. Two frames give scroll reveals time to start.
 */
export async function accessibilityViolations(page: Page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  return (await new AxeBuilder({ page }).analyze()).violations;
}
