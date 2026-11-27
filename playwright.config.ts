import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Tests sign in as the seeded demo accounts; their password (SEED_PASSWORD) lives in .env.local.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// End-to-end tests run against the local app + local Supabase with seeded demo data.
// Uses the installed Google Chrome (no browser download). Tests share one database, so they run serially.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3100",
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /smoke\.spec\.ts/ },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
