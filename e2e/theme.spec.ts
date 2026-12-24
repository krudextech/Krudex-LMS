import { expect, test, type Page } from "@playwright/test";
import { DEMO_PASSWORD, login, submitLogin } from "./helpers/login";
import { mail } from "./helpers/session";

// The CSS pipeline minifies #000000 to #000, so expand short hex before comparing.
const bg = async (page: Page) => {
  const value = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
  return value.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
};
const setTheme = (page: Page, value: string) => page.context().addCookies([{ name: "krudex-theme", value, domain: "localhost", path: "/" }]);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
});

test("/ is dark for a visitor with no theme cookie", async ({ page }) => {
  await page.goto("/");
  expect(await bg(page)).toBe("#000000");
});

test("/ is dark when the cookie says system", async ({ page }) => {
  await setTheme(page, "system");
  await page.goto("/");
  expect(await bg(page)).toBe("#000000");
});

test("/ is light when the visitor chose light", async ({ page }) => {
  await setTheme(page, "light");
  await page.goto("/");
  expect(await bg(page)).toBe("#fafafa");
});

test("printing a public page uses the light palette", async ({ page }) => {
  await page.goto("/");
  const overlay = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--overlay").trim());
  const screenOverlay = await overlay();
  await page.emulateMedia({ media: "print", colorScheme: "light" });
  expect(await bg(page)).toBe("#ffffff");
  expect(await overlay()).not.toBe(screenOverlay);
});

test("/login is dark by default", async ({ page }) => {
  await page.goto("/login");
  expect(await bg(page)).toBe("#000000");
});

test("the app follows the device again after leaving a public page", async ({ page, isMobile }) => {
  test.skip(isMobile, "the My learning link is hidden at phone width");
  await login(page, mail("amara.okonkwo"));
  await page.goto("/courses");
  expect(await bg(page)).toBe("#000000");
  await page.getByRole("link", { name: "My learning" }).click();
  await page.waitForURL(/\/my-learning/);
  await expect.poll(() => bg(page)).toBe("#fafafa");
});

test("the app follows the device after logging in from a public page", async ({ page }) => {
  await page.goto("/login");
  expect(await bg(page)).toBe("#000000");
  await submitLogin(page, mail("amara.okonkwo"), DEMO_PASSWORD);
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
  await expect.poll(() => bg(page)).toBe("#fafafa");
});
