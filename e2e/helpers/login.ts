import type { Page } from "@playwright/test";

// The demo accounts' password comes from .env.local (loaded by playwright.config.ts), never from source.
const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword) throw new Error("SEED_PASSWORD is not set. Add it to .env.local (see .env.example) and run pnpm seed.");
export const DEMO_PASSWORD: string = seedPassword;

/** Fills and submits the password form on the current /login page. */
export async function submitLogin(page: Page, email: string, password: string) {
  await page.getByRole("textbox", { name: /^Email/ }).fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

/** Signs in through the real /login form (password tab) and waits until the app leaves /login. */
export async function login(page: Page, email: string) {
  await page.goto("/login");
  await submitLogin(page, email, DEMO_PASSWORD);
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), {
    timeout: 30_000,
  });
}
