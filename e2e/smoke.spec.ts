import { expect, test } from "@playwright/test";
import { hasNoHorizontalOverflow, psql } from "./helpers/session";

// Runs in both projects (desktop and Pixel 7), so nothing here depends on the viewport width.
test("landing renders the hero and a working search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Learn something useful, for free." })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search courses" });
  await expect(search).toBeVisible();
  await expect(page.getByRole("link", { name: "Start learning free" })).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);

  await search.fill("sql");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/courses\?q=sql/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: /SQL/i }).first()).toBeVisible();
  await expect(page.getByText(/^\d+ courses?$/)).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});

test("the X slides together in the landing hero, without scrolling, on every screen size", async ({ page }) => {
  await page.goto("/");
  const mark = page.locator("[data-hero-mark]");
  await expect(mark).toBeInViewport({ ratio: 0.5 });
  const names = await mark.evaluate((el) => [".krx-chevron-left", ".krx-chevron-right"].map((s) => getComputedStyle(el.querySelector(s)!).animationName));
  expect(names).toEqual(["krx-from-left", "krx-from-right"]);
});

test("landing hero is fully visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(400);
  const h1 = page.getByRole("heading", { level: 1 });
  expect(await h1.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  expect(await h1.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  const mark = page.locator("[data-hero-mark]");
  await expect(mark).toHaveCount(1);
  await expect(mark).toHaveAttribute("aria-hidden", "true");
  // The fade-out edges must meet the visible viewBox edges, not hide part of the lines.
  expect(await mark.locator(".krx-hero-lines").evaluate((el) => getComputedStyle(el).maskImage)).toContain("86.7%");
});

// A revealed block must end fully visible, whether the browser runs scroll-driven animations or not.
async function expectRevealed(page: import("@playwright/test").Page) {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: "How Krudex works" });
  await heading.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const style = await heading.evaluate((el) => {
    const block = el.closest(".krx-reveal") ?? el;
    const cs = getComputedStyle(block);
    return { opacity: cs.opacity, transform: cs.transform };
  });
  expect(style.opacity).toBe("1");
  expect(style.transform).toBe("none");
  expect(await page.locator(".krx-reveal").count()).toBeGreaterThan(0);
  const showcase = page.getByRole("region", { name: "Certificates anyone can check" });
  await showcase.scrollIntoViewIfNeeded();
  const tilt = showcase.locator(".krx-tilt-in");
  await tilt.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect(await tilt.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  expect(await tilt.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
}

test("landing sections are visible after scrolling in", async ({ page }) => {
  await expectRevealed(page);
});

// Browsers without scroll-driven animations (Firefox today) never match the @supports block, so
// deleting it is the same as running there. Nothing may be stuck hidden, and nobody has scrolled.
test("landing sections are visible without scrolling animations", async ({ page }) => {
  await page.goto("/");
  const removed = await page.evaluate(() => {
    let n = 0;
    for (const sheet of document.styleSheets) {
      for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
        const rule = sheet.cssRules[i];
        if (rule instanceof CSSSupportsRule && rule.cssText.includes(".krx-reveal")) {
          sheet.deleteRule(i);
          n++;
        }
      }
    }
    return n;
  });
  expect(removed).toBeGreaterThan(0);
  const below = page.locator(".krx-reveal").last();
  expect(await below.evaluate((el) => el.getBoundingClientRect().top > innerHeight)).toBe(true);
  expect(await below.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  expect(await below.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("landing sections are visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectRevealed(page);
});

test("the category strip shows real counts", async ({ page }) => {
  await page.goto("/");
  const tile = page.getByRole("link", { name: /^Data\b.*\d+ courses?/ });
  await expect(tile).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
  const count = (await tile.innerText()).match(/\d+ courses?/)![0];
  await tile.click();
  await expect(page).toHaveURL(/\/courses\?category=data/);
  // The results count is the live paragraph; filter chips and tiles may show counts too.
  await expect(page.getByRole("paragraph").filter({ hasText: new RegExp(`^${count}$`) })).toBeVisible();
});

test("how Krudex works has three illustrated steps", async ({ page }) => {
  await page.goto("/");
  const how = page.getByRole("region", { name: "How Krudex works" });
  const steps = how.getByRole("listitem");
  await expect(steps).toHaveCount(3);
  for (const step of await steps.all()) await expect(step.locator("svg")).toHaveCount(1);
  for (const name of ["Pick a course", "Learn at your pace", "Earn a certificate"]) {
    await expect(how.getByRole("heading", { level: 3, name })).toBeVisible();
  }
});

test("landing has one h1 and the showcase is decorative", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const heading = page.getByRole("heading", { name: "Certificates anyone can check" });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();
  await expect(page.getByText("Sample certificate for a fictional learner.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your free account" })).toHaveAttribute("href", "/signup");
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

test("course page counts up to the real numbers", async ({ page }) => {
  // Record animation starts from the first paint: on a slow dev server the 600 ms count-up can finish before
  // goto() returns, so polling getAnimations() afterwards would miss it.
  await page.addInitScript(() => {
    const w = window as unknown as { __starts: string[] };
    w.__starts = [];
    document.addEventListener("animationstart", (e) => w.__starts.push(e.animationName), true);
  });
  await page.goto("/courses/sql-for-product-analysts");
  const lessons = page.getByRole("listitem").filter({ hasText: /lessons?/ }).first();
  // textContent: innerText would put the visually hidden number on its own line.
  const text = ((await lessons.textContent()) ?? "").replace(/\s+/g, " ").trim();
  expect(text).toMatch(/^\d+ lessons?/);
  const end = Number(text.match(/^\d+/)![0]);
  const count = lessons.locator(".krx-count");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __starts: string[] }).__starts)).toContain("krx-count");
  await page.waitForTimeout(800);
  expect(await count.evaluate((el) => getComputedStyle(el).getPropertyValue("--krx-n"))).toBe(String(end));
});

test("course page counts are final at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/courses/sql-for-product-analysts");
  const lessons = page.getByRole("listitem").filter({ hasText: /lessons?/ }).first();
  const end = ((await lessons.textContent()) ?? "").trim().match(/^\d+/)![0];
  const count = lessons.locator(".krx-count");
  expect(await count.evaluate((el) => getComputedStyle(el).getPropertyValue("--krx-n"))).toBe(end);
  expect(await count.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test("course cards tilt toward a fine pointer only", async ({ page, isMobile }) => {
  await page.goto("/");
  const card = page.getByRole("region", { name: "Popular right now" }).getByRole("article").first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const tilt = card.locator("xpath=..");
  const read = () =>
    tilt.evaluate((el) => ({ rx: el.style.getPropertyValue("--rx"), ry: el.style.getPropertyValue("--ry"), transform: getComputedStyle(el).transform }));
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
  await page.waitForTimeout(400);
  const hovered = await read();
  if (isMobile) {
    expect(["", "0deg"]).toContain(hovered.ry);
    expect(hovered.transform).toBe("none");
    return;
  }
  expect(parseFloat(hovered.ry)).toBeGreaterThan(0);
  expect(parseFloat(hovered.rx)).toBeGreaterThan(0);
  expect(hovered.transform).not.toBe("none");
  await page.mouse.move(1, 1);
  await page.waitForTimeout(400);
  const left = await read();
  expect(left.rx).toBe("0deg");
  expect(left.ry).toBe("0deg");
  expect(left.transform).toBe("none");
});

test("course cards stay flat under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.getByRole("region", { name: "Popular right now" }).getByRole("article").first();
  await card.scrollIntoViewIfNeeded();
  const tilt = card.locator("xpath=..");
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
  await page.waitForTimeout(400);
  const style = await tilt.evaluate((el) => ({ ry: el.style.getPropertyValue("--ry"), transform: getComputedStyle(el).transform }));
  expect(["", "0deg"]).toContain(style.ry);
  expect(style.transform).toBe("none");
});

test("landing sections can be read before they are scrolled to", async ({ page }) => {
  await page.goto("/");
  const hidden = await page.locator(".krx-reveal, .krx-tilt-in").evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "1").length);
  expect(hidden).toBe(0);
});

test("the landing demo finds the chosen number by halving", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("region", { name: /^Find \d+ in as few checks/ });
  await demo.getByRole("button", { name: "8", exact: true }).click();
  await expect(demo.getByRole("heading", { name: /^Find 8 / })).toBeVisible();
  const check = demo.getByRole("button", { name: "Check the middle" });
  await check.click();
  await expect(demo.getByText(/^34 is too big/)).toBeVisible();
  await check.click();
  await check.click();
  await expect(demo.getByText(/^Found 8 in 3 checks/)).toBeVisible();
  await expect(demo.getByRole("button", { name: "Start over" })).toBeVisible();
});

test("choosing a filter applies it, and clearing it resets the field", async ({ page, isMobile }) => {
  await page.goto("/courses");
  if (isMobile) await page.getByText("Filters", { exact: true }).click();
  const category = page.getByRole("combobox", { name: "Category" });
  await category.selectOption({ label: "Design" });
  await expect(page).toHaveURL(/category=design/);
  await expect(page.getByRole("heading", { level: 3, name: "Accessible Interface Design" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "SQL for Product Analysts" })).toHaveCount(0);
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByRole("heading", { level: 3, name: "SQL for Product Analysts" })).toBeVisible();
  await expect(category).toHaveValue("");
});

test("filters stay usable at every width", async ({ page, isMobile }) => {
  await page.goto("/courses");
  const category = page.getByRole("combobox", { name: "Category" });
  if (isMobile) {
    await expect(category).toBeHidden();
    await page.getByText("Filters", { exact: true }).click();
  }
  await expect(category).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});

test("auth pages show the brand mark beside the form", async ({ page, isMobile }) => {
  await page.goto("/login");
  const mark = page.locator("[data-hero-mark]");
  if (isMobile) await expect(mark).toBeHidden();
  else await expect(mark).toBeVisible();
});

const certificateCode = () => psql("select code from certificates order by code limit 1");

test("verify draws the frame, then stamps it", async ({ page, isMobile }) => {
  await page.goto(`/verify/${certificateCode()}`);
  await expect(page.getByText("Verified certificate")).toBeVisible();
  await page.waitForTimeout(1500);
  const stamp = page.getByText("Verified", { exact: true });
  expect(await stamp.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  if (isMobile) return;
  // Reading the computed animation off a real pathLength element proves the [pathLength] selector matches in the built CSS.
  const frame = page.locator(".krx-draw path[pathLength]").first();
  expect(await frame.evaluate((el) => getComputedStyle(el).animationName)).toBe("krx-dash");
  expect(["0", "0px"]).toContain(await frame.evaluate((el) => getComputedStyle(el).strokeDashoffset));
});

test("verify with reduced motion shows everything at once", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/verify/${certificateCode()}`);
  await page.waitForTimeout(300);
  const stamp = page.getByText("Verified", { exact: true });
  expect(await stamp.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  if (isMobile) return;
  const frame = page.locator(".krx-draw path[pathLength]").first();
  expect(await frame.evaluate((el) => el.getAnimations().length)).toBe(0);
});
