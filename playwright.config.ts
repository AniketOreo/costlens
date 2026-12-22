import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // Locally, use the Chrome already installed. CI downloads its own browser.
  use: { baseURL: url, trace: "retain-on-failure", channel: process.env.CI ? undefined : "chrome" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "mobile", use: devices["Pixel 7"] },
  ],
  // The intake box is shown, but its endpoint is mocked in tests/e2e/intake.spec.ts.
  // Blank keys win over .env.local, so a test can never write to a real database, spend money or send email.
  webServer: {
    command: "npm run build && npm start -- -p 3100",
    url,
    timeout: 180_000,
    env: { INTAKE_ENABLED: "true", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", GEMINI_API_KEY: "", RESEND_API_KEY: "" },
  },
});
