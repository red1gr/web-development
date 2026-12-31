import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: "http://localhost:4173",
    // Set CHROME_PATH to use an installed browser instead of Playwright's download.
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: {
    command: "node bin/webkit.js serve site 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
