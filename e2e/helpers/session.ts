import { execSync } from "node:child_process";
import type { Browser, Page } from "@playwright/test";
import { login } from "./login";

export const BASE_URL = "http://localhost:3100";
export const mail = (name: string) => `${name}@example.com`;

/** A second signed-in browser session (own cookies) so one journey can switch between people. */
export async function openAs(browser: Browser, email: string) {
  const context = await browser.newContext({ baseURL: BASE_URL });
  const page = await context.newPage();
  await login(page, email);
  return { context, page };
}

/** Read-only query against the local database, for ids the UI doesn't expose. */
export const psql = (sql: string) =>
  execSync(`docker exec supabase_db_krudex-lms psql -U postgres -tAc "${sql}"`, { encoding: "utf8" }).trim();

/** The page never scrolls sideways. */
export const hasNoHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** Radix toasts duplicate their text in a live region, so match the first one. */
export const toastText = (page: Page, text: string | RegExp) => page.getByText(text).first();

/** 1x1 PNG, small enough to pass the cover-image rules. */
export const TINY_PNG = {
  name: "cover.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};
