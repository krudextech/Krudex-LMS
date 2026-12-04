import { expect, test, type Locator, type Page } from "@playwright/test";
import { login } from "./helpers/login";
import { hasNoHorizontalOverflow, mail, psql } from "./helpers/session";

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/kitchen-sink");
});

const anim = (target: Locator) =>
  target.evaluate((el) => {
    const s = getComputedStyle(el);
    return { name: s.animationName, duration: s.animationDuration };
  });

// Presses Escape and reads the element's animation one frame later, while Presence still keeps it mounted.
const escapeAndRead = (target: Locator) =>
  target.evaluate(async (el) => {
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const s = getComputedStyle(el);
    return { name: s.animationName, duration: s.animationDuration };
  });

test("overlays exit faster than they enter", async ({ page }) => {
  await page.getByRole("button", { name: "Grade submission" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await anim(dialog)).toEqual({ name: "krx-pop-in", duration: "0.2s" });
  expect(await escapeAndRead(dialog)).toEqual({ name: "krx-pop-out", duration: "0.12s" });
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Course actions" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  expect(await menu.evaluate((el) => getComputedStyle(el).getPropertyValue("--radix-dropdown-menu-content-transform-origin"))).not.toBe("");
  expect(await anim(menu)).toEqual({ name: "krx-pop-in", duration: "0.2s" });
  expect(await escapeAndRead(menu)).toEqual({ name: "krx-pop-out", duration: "0.12s" });
  await expect(menu).toBeHidden();
});

test("sheets slide in and out of their edge", async ({ page }) => {
  await page.getByRole("button", { name: "Open curriculum (left)" }).click();
  const sheet = page.getByRole("dialog", { name: "Curriculum" });
  await expect(sheet).toBeVisible();
  expect(await anim(sheet)).toEqual({ name: "krx-sheet-in", duration: "0.2s" });
  expect(await escapeAndRead(sheet)).toEqual({ name: "krx-sheet-out", duration: "0.12s" });
  await expect(sheet).toBeHidden();
});

test("toasts slide up and leave the same way", async ({ page }) => {
  await page.getByRole("button", { name: "Neutral toast" }).click();
  // role="status" is Radix's visually hidden announcer; the animated element is the list item.
  const toast = page.getByRole("listitem").filter({ hasText: "Note saved" });
  await expect(toast).toBeVisible();
  expect((await anim(toast)).name).toBe("krx-toast-in");
  const exit = await toast.evaluate(async (el) => {
    el.querySelector<HTMLButtonElement>("button[aria-label='Dismiss notification']")?.click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return getComputedStyle(el).animationName;
  });
  expect(exit).toBe("krx-toast-out");
  await expect(toast).toBeHidden();
});

test("a toast still dismisses itself on its timeout", async ({ page }) => {
  await page.clock.install();
  await page.goto("/dev/kitchen-sink");
  await page.getByRole("button", { name: "Neutral toast" }).click();
  const toast = page.getByRole("listitem").filter({ hasText: "Note saved" });
  await expect(toast).toBeVisible();
  await page.clock.runFor(6500);
  await expect(toast).toBeHidden();
});

test("reduced motion: overlays fade in and leave at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Grade submission" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect((await anim(dialog)).name).toBe("krx-fade");
  const scale = await dialog.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(scale).toBe(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden({ timeout: 100 });
});

test("skeletons shimmer linearly", async ({ page }) => {
  const sample = page
    .getByRole("heading", { name: "Skeleton card (aria-busy region)" })
    .locator("xpath=following-sibling::*//div[@aria-hidden='true']")
    .first();
  const shimmer = () =>
    sample.evaluate((el) => {
      const s = getComputedStyle(el, "::after");
      return { name: s.animationName, timing: s.animationTimingFunction, display: s.display };
    });
  expect(await shimmer()).toMatchObject({ name: "krx-shimmer", timing: "linear" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await shimmer()).display).toBe("none");
});

test("dashboard lists stagger in", async ({ page }) => {
  await login(page, mail("amara.okonkwo"));
  await page.goto("/dashboard");
  const row = page.getByRole("region", { name: "My courses" }).getByRole("listitem").first();
  expect((await anim(row)).name).toBe("krx-rise");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await anim(row)).name).toBe("none");
});

const RINGS_SEEN_KEY = "krudex-rings-seen";

const continueRegion = (page: Page) => page.getByRole("region", { name: "Continue where you left off" });
const ringCircle = (page: Page) => continueRegion(page).getByRole("progressbar").locator("circle.krx-ring");
const ringAnimation = (page: Page) => ringCircle(page).evaluate((el) => getComputedStyle(el).animationName);
const html = (page: Page) => page.locator("html");

/** Signs in, opens the dashboard and waits for the rings flag, moves to a page without RingsSeen, then forgets the key: a device that has not seen the rings. */
async function freshDeviceOnDashboard(page: Page) {
  await login(page, mail("amara.okonkwo"));
  await page.goto("/dashboard");
  await expect(html(page)).toHaveAttribute("data-rings-seen", "");
  // Leave the dashboard before forgetting the key, so no late RingsSeen effect can write it back.
  await page.goto("/courses");
  await page.evaluate((key) => localStorage.removeItem(key), RINGS_SEEN_KEY);
}

/** Holds RingsSeen's 400 ms timeout (the only 400 ms timer on the page) until `releaseRingsTimer`; after that, 400 ms timers run normally,
 *  so the release works even if the effect had not run yet. */
async function holdRingsTimer(page: Page) {
  await page.addInitScript(() => {
    const held: (() => void)[] = [];
    let released = false;
    const real = window.setTimeout.bind(window);
    window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) =>
      ms === 400 && !released ? (held.push(() => (fn as (...a: unknown[]) => void)(...args)), 0) : real(fn, ms, ...args)) as typeof window.setTimeout;
    (window as unknown as { releaseRings: () => void }).releaseRings = () => {
      released = true;
      held.splice(0).forEach((run) => run());
    };
  });
}
const releaseRingsTimer = (page: Page) => page.evaluate(() => (window as unknown as { releaseRings: () => void }).releaseRings());

test("continue card cover fills its column", async ({ page }) => {
  await login(page, mail("amara.okonkwo"));
  const measure = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.goto("/dashboard");
    await expect(continueRegion(page)).toBeVisible();
    return continueRegion(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      const art = el.querySelector("svg, img")!.getBoundingClientRect();
      return { region: r.toJSON(), art: art.toJSON() };
    });
  };

  // Side by side the cover must be wide enough for the crop to keep the whole title (about 1.45:1 or wider); stacked it is 16:9.
  for (const [width, height] of [
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    const { art } = await measure(width, height);
    expect(art.width / art.height, `cover ratio at ${width}`).toBeGreaterThanOrEqual(1.45);
  }

  const wide = await measure(1440, 900);
  expect(Math.abs(wide.region.height - wide.art.height)).toBeLessThanOrEqual(2);
  expect(Math.abs(wide.region.left - wide.art.left)).toBeLessThanOrEqual(1);

  const narrow = await measure(390, 844);
  expect(Math.abs(narrow.region.width - narrow.art.width)).toBeLessThanOrEqual(2);
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});

test("rings fill once per device", async ({ page }) => {
  await freshDeviceOnDashboard(page);
  await holdRingsTimer(page);

  // First view: no flag yet, so the ring fills. The held timer keeps the flag from landing mid-assert.
  await page.goto("/dashboard");
  await expect(continueRegion(page)).toBeVisible();
  await expect(html(page)).not.toHaveAttribute("data-rings-seen", "");
  expect(await ringAnimation(page)).toBe("krx-ring-fill");
  await releaseRingsTimer(page);
  await expect(html(page)).toHaveAttribute("data-rings-seen", "");
  expect(await ringAnimation(page)).toBe("none");

  // Later view: the pre-paint script restores the flag before the document finishes parsing, so the ring never starts.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { seenAtDcl: boolean }).seenAtDcl = document.documentElement.hasAttribute("data-rings-seen");
    });
  });
  await page.reload();
  await expect(continueRegion(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { seenAtDcl: boolean }).seenAtDcl)).toBe(true);
  expect(await ringAnimation(page)).toBe("none");
});

test("rings do not animate under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await freshDeviceOnDashboard(page);
  await holdRingsTimer(page);
  await page.goto("/dashboard");
  await expect(continueRegion(page)).toBeVisible();
  // The flag is absent here, so only the reduced-motion rule can be switching the fill off.
  await expect(html(page)).not.toHaveAttribute("data-rings-seen", "");
  expect(await ringAnimation(page)).toBe("none");
});

test("weekly goal shows minutes against the goal", async ({ page }) => {
  await login(page, mail("amara.okonkwo"));
  await page.goto("/dashboard");
  const goal = page.getByRole("region", { name: "Weekly goal" });
  await expect(goal.getByText(/ this week · goal /)).toBeVisible();
});

// Tendai has no other spec. Each test that completes a lesson gets its own unfinished article (no notes on any of them).
const LEARNER = mail("tendai.moyo");
const lessonUrl = (course: string, title: string) =>
  `/learn/${course}/${psql(`select l.id from lessons l join modules m on m.id=l.module_id join courses c on c.id=m.course_id where c.slug='${course}' and l.title='${title}'`)}`;
const SQL = "sql-for-product-analysts";
const TS = "typescript-from-the-ground-up";
const ARTICLE_A = { course: SQL, title: "GROUP BY, HAVING and counting the right thing" };
const ARTICLE_B = { course: SQL, title: "CTEs: making long queries readable" };
const ARTICLE_D = { course: TS, title: "Narrowing: how the compiler follows your logic" };
const ARTICLE_C = { course: TS, title: "Primitive types, inference and annotations" };

// Finite animations only: skeleton shimmers and other infinite loops are not what these tests measure.
const runningFinite = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity).length);
// Records every finite animation that starts from now on. Unlike polling for "none running", it also catches one that starts and ends within a poll interval.
const recordFiniteStarts = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { startedAnimations: string[] };
    w.startedAnimations = [];
    document.addEventListener(
      "animationstart",
      (e) => {
        // Shimmers run on ::after, which element.getAnimations() leaves out, so look through the whole document.
        const a = document
          .getAnimations()
          .find((x) => (x as CSSAnimation).animationName === e.animationName && (x.effect as KeyframeEffect).target === e.target && ((x.effect as KeyframeEffect).pseudoElement ?? "") === e.pseudoElement);
        if (a?.effect?.getComputedTiming().iterations !== Infinity) w.startedAnimations.push(e.animationName);
      },
      true,
    );
  });
const startedAnimations = (page: Page) => page.evaluate(() => (window as unknown as { startedAnimations: string[] }).startedAnimations);
const player = (page: Page) => page.getByRole("main");
const h1 = (page: Page, name: string) => player(page).getByRole("heading", { level: 1, name });

test("completing a lesson draws the check and pulses its tick", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto(lessonUrl(ARTICLE_A.course, ARTICLE_A.title));
  await expect(h1(page, ARTICLE_A.title)).toBeVisible();
  // Both elements are swapped for plain icons ~250 ms after they start, so record the starts instead of reading them later.
  await recordFiniteStarts(page);
  await player(page).getByRole("button", { name: "Mark complete" }).click();
  await expect(player(page).getByRole("status").filter({ hasText: "Lesson complete" })).toBeVisible();
  await expect.poll(() => startedAnimations(page)).toEqual(expect.arrayContaining(["krx-dash", "krx-tick-pop"]));
});

test("lesson navigation runs no animations", async ({ page }) => {
  await login(page, LEARNER);
  const startUrl = lessonUrl(ARTICLE_C.course, ARTICLE_C.title);
  await page.goto(startUrl);
  await expect(h1(page, ARTICLE_C.title)).toBeVisible();
  await player(page).getByRole("button", { name: "Mark complete" }).click();
  await expect(player(page).getByRole("status").filter({ hasText: "Lesson complete" })).toBeVisible();
  await expect.poll(() => runningFinite(page)).toBe(0);
  await recordFiniteStarts(page);

  await page.keyboard.press("k");
  await expect(page).not.toHaveURL(startUrl);
  await expect(h1(page, ARTICLE_C.title)).toHaveCount(0);
  await expect(player(page).getByRole("heading", { level: 1 })).toBeVisible();
  await expect.poll(() => runningFinite(page)).toBe(0);

  // Back to the lesson that is now done: it opens already complete, so nothing draws or pulses.
  await page.keyboard.press("j");
  await expect(h1(page, ARTICLE_C.title)).toBeVisible();
  const status = player(page).getByRole("status").filter({ hasText: "Lesson complete" });
  await expect(status).toBeVisible();
  await expect(status.locator("svg.krx-check")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Course curriculum" }).locator(".krx-tick-pop")).toHaveCount(0);
  await expect.poll(() => runningFinite(page)).toBe(0);
  expect(await startedAnimations(page)).toEqual([]);
});

test("leaving mid-draw does not replay it on return", async ({ page }) => {
  await login(page, LEARNER);
  const startUrl = lessonUrl(ARTICLE_D.course, ARTICLE_D.title);
  await page.goto(startUrl);
  await expect(h1(page, ARTICLE_D.title)).toBeVisible();
  await player(page).getByRole("button", { name: "Mark complete" }).click();
  await expect(player(page).getByRole("status").filter({ hasText: "Lesson complete" })).toBeVisible();
  // Straight away: the 250 ms draw and pulse are still running, so hiding the route cancels them.
  await page.keyboard.press("k");
  await expect(page).not.toHaveURL(startUrl);
  await expect(player(page).getByRole("heading", { level: 1 })).toBeVisible();
  await recordFiniteStarts(page);
  // The next lesson here is a quiz, which takes keyboard focus, so go back with the button instead of J.
  await page.getByRole("link", { name: "Previous" }).click();
  await expect(h1(page, ARTICLE_D.title)).toBeVisible();
  await expect(player(page).getByRole("status").filter({ hasText: "Lesson complete" })).toBeVisible();
  await page.waitForTimeout(400);
  expect(await startedAnimations(page)).toEqual([]);
});

test("reduced motion: completing a lesson is instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await login(page, LEARNER);
  await page.goto(lessonUrl(ARTICLE_B.course, ARTICLE_B.title));
  await expect(h1(page, ARTICLE_B.title)).toBeVisible();
  await recordFiniteStarts(page);
  await player(page).getByRole("button", { name: "Mark complete" }).click();
  await expect(player(page).getByRole("status").filter({ hasText: "Lesson complete" })).toBeVisible();
  // Let a 250 ms pulse have time to start, then check that none did.
  await page.waitForTimeout(400);
  expect(await startedAnimations(page)).toEqual([]);
});

test("notes empty state is compact", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, LEARNER);
  await page.goto(lessonUrl(ARTICLE_B.course, ARTICLE_B.title));
  const panel = page.getByRole("complementary", { name: "Notes and resources" });
  const empty = panel.getByRole("heading", { name: "No notes yet" }).locator("xpath=ancestor::div[contains(@class,'border-dashed')][1]");
  await expect(empty).toBeVisible();
  expect((await empty.boundingBox())!.height).toBeLessThanOrEqual(160);
});

test("admin status chips carry a dot and a label", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, mail("ngozi.adebayo"));
  await page.goto("/admin/users");
  const cell = page.getByRole("cell").filter({ hasText: /^Active$/ }).first();
  await expect(cell).toBeVisible();
  await expect(cell.locator('[aria-hidden="true"]')).toHaveCount(1);
});

test("user table header is compact", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, mail("ngozi.adebayo"));
  await page.goto("/admin/users");
  const th = page.getByRole("columnheader", { name: "User", exact: true });
  await expect(th).toBeVisible();
  expect(await th.evaluate((el) => getComputedStyle(el).textTransform)).toBe("uppercase");
});
