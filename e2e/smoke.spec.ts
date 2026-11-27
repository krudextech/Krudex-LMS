import { expect, test } from "@playwright/test";
import { hasNoHorizontalOverflow } from "./helpers/session";

// Runs in both projects (desktop and Pixel 7), so nothing here depends on the viewport width.
test("landing renders the hero and a working search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Learn something useful, for free." })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search courses" });
  await expect(search).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);

  await search.fill("sql");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/courses\?q=sql/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: /SQL/i }).first()).toBeVisible();
  await expect(page.getByText(/^\d+ courses?$/)).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});

test("a course page shows the enroll bar", async ({ page }) => {
  await page.goto("/courses/sql-for-product-analysts");
  await expect(page.getByRole("heading", { level: 1, name: "SQL for Product Analysts" })).toBeVisible();
  const bar = page.getByRole("complementary", { name: "Enrollment" });
  await expect(bar.getByRole("link", { name: /^Enroll/ })).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});

test("the login page renders", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Log in" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Email/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log in", exact: true })).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});
