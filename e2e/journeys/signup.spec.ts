import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, submitLogin } from "../helpers/login";
import { confirmationLink } from "../helpers/mail";
import { mail } from "../helpers/session";

test.describe.configure({ mode: "serial" });

test("a visitor signs up, confirms by email, onboards and reaches an empty dashboard", async ({ page }) => {
  const email = `e2e+${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.getByLabel(/^Full name/).fill("Eve Tester");
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Password/).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  // Opening the link in the same context keeps the PKCE verifier cookie the callback needs.
  await page.goto(await confirmationLink(email));
  await expect(page).toHaveURL(/\/onboarding$/);

  // The inputs are visually hidden inside clickable tiles, so click the tiles.
  const tiles = page.locator("label").filter({ has: page.getByRole("checkbox") });
  await tiles.nth(0).click();
  await tiles.nth(1).click();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
  await page.locator("label").filter({ hasText: "2 hours" }).click();
  await expect(page.getByRole("radio", { name: /2 hours/ })).toBeChecked();
  await page.getByRole("button", { name: "Start learning" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome back, Eve" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "You haven't started a course yet" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Browse courses" }).first()).toHaveAttribute("href", "/courses");

  // No ring exists yet, so the rings-seen flag must stay unset (it would suppress their first fill). Wait past RingsSeen's 400 ms timer.
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => localStorage.getItem("krudex-rings-seen"))).toBeNull();
  await expect(page.locator("html")).not.toHaveAttribute("data-rings-seen", "");
});

test("logging in with a wrong password shows the error", async ({ page }) => {
  await page.goto("/login");
  await submitLogin(page, mail("amara.okonkwo"), "not-the-password");
  await expect(page.getByText(/That email and password don.t match/)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("a visitor sent to /login from /dashboard returns there after logging in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await submitLogin(page, mail("amara.okonkwo"), DEMO_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome back, Amara" })).toBeVisible();
});

test("logging out returns to the landing page with Log in available", async ({ page }) => {
  await page.goto("/login");
  await submitLogin(page, mail("amara.okonkwo"), DEMO_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: /Account menu for/ }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
  await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
});
