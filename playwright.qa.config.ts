import { defineConfig, devices } from "@playwright/test";

// QA-01: one scenario against a deployed site (`pnpm test:qa`), nothing is started here.
process.env.QA = "1";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "full-journey.spec.ts",
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001",
    trace: "retain-on-failure",
  },
});
