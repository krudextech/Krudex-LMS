import { expect, test } from "@playwright/test";
import { login } from "./helpers/login";
import { hasNoHorizontalOverflow, mail } from "./helpers/session";

const LEARNER = mail("amara.okonkwo");
const PHONE = { width: 390, height: 844 };

test("a learner keeps their navigation in the public catalog", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto("/dashboard");
  const header = page.getByRole("banner");
  const nav = header.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  const labels = await nav.getByRole("link").allTextContents();
  // Records whether the visitor's "Log in" is ever visible while the learner's header loads.
  await page.evaluate(() => {
    const seen = () => {
      const link = [...document.querySelectorAll("header a[href='/login']")].find((el) => el.checkVisibility({ visibilityProperty: true }));
      if (link) document.documentElement.dataset.sawLogin = "yes";
      requestAnimationFrame(seen);
    };
    seen();
  });
  await nav.getByRole("link", { name: "Courses" }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await expect(nav.getByRole("link", { name: "Courses" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link")).toHaveText(labels);
  await expect(header.getByRole("link", { name: /^Notifications/ })).toBeVisible();
  await expect(header.getByRole("link", { name: "Log in" })).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-saw-login");
});

test("on a phone the tab bar stays in the catalog and gives way to the course page's own bar", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await login(page, LEARNER);
  await page.goto("/courses");
  const tabs = page.getByRole("navigation", { name: "Main" });
  await expect(tabs.getByRole("link", { name: "Learning" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(0);
  await page.getByRole("heading", { level: 3, name: "Accessible Interface Design" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1, name: "Accessible Interface Design" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Learning" })).toHaveCount(0);
});

test("a visitor's phone menu leads to every main page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  for (const name of ["Courses", "Teach on Krudex", "Sign up free", "Log in"]) await expect(menu.getByRole("link", { name })).toBeVisible();
  await menu.getByRole("link", { name: "Check a certificate" }).click();
  await expect(page).toHaveURL(/\/verify$/);
  await expect(menu).toBeHidden();
});

test("the Studio menu opens on a phone", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await login(page, mail("priya.raman"));
  await page.goto("/studio");
  await page.getByRole("button", { name: "Open Studio navigation" }).click();
  await page.getByRole("dialog", { name: "Studio" }).getByRole("link", { name: "Grading" }).click();
  await expect(page).toHaveURL(/\/studio\/grading$/);
});

test("header search opens from the keyboard, matches unfinished words and opens a course", async ({ page }) => {
  await page.goto("/teach");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const search = page.getByRole("dialog", { name: "Search courses" });
  await expect(async () => {
    await page.keyboard.press("ControlOrMeta+k");
    await expect(search).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(search.getByRole("link", { name: "Design", exact: true })).toBeVisible();
  const field = search.getByRole("searchbox");
  await expect(field).toBeFocused();
  await field.fill("typesc");
  await expect(search.getByRole("status")).toHaveText("1 course");
  await search.getByRole("link", { name: /TypeScript from the Ground Up/ }).click();
  await expect(page).toHaveURL(/\/courses\/typescript/);
  await expect(search).toBeHidden();
});

test("browser autofill does not crash the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/teach");
  const search = page.getByRole("dialog", { name: "Search courses" });
  // Opening the search proves the key listener is attached before the event under test is sent.
  await expect(async () => {
    await page.keyboard.press("ControlOrMeta+k");
    await expect(search).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Chrome announces an autofilled field with a plain "keydown" event that has no `key`.
  await search.getByRole("searchbox").evaluate((el) => el.dispatchEvent(new Event("keydown", { bubbles: true })));
  expect(errors).toEqual([]);
});

test("header search explains an empty result, and Enter opens the catalog", async ({ page }) => {
  await page.goto("/teach");
  await page.getByRole("button", { name: "Search courses" }).click();
  const search = page.getByRole("dialog", { name: "Search courses" });
  await search.getByRole("searchbox").fill("zzzz");
  await expect(search.getByText(/No courses match “zzzz”/)).toBeVisible();
  await search.getByRole("searchbox").fill("sql");
  await search.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/\/courses\?q=sql$/);
  await expect(search).toBeHidden();
});

test("the account menu switches the theme and stays open", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Account menu for/ }).click();
  const menu = page.getByRole("menu");
  await menu.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(menu.getByRole("menuitemradio", { name: "Light" })).toBeChecked();
  await menu.getByRole("menuitem", { name: "Saved" }).click();
  await expect(page).toHaveURL(/\/saved$/);
});
