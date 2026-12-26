import { expect, test, type Page } from "@playwright/test";
import { login } from "../helpers/login";
import { hasNoHorizontalOverflow, mail, openAs, psql, toastText } from "../helpers/session";

// Alexandra has done one DSA lesson and has no other spec that depends on this course.
const LEARNER = mail("alexandra.vanderwesthuizen");
const DSA = "dsa-from-scratch-to-advanced";
const lessonId = (title: string) => psql(`select l.id from lessons l join courses c on c.id=l.course_id where c.slug='${DSA}' and l.title='${title}'`);
const exercise = (entry: string) => {
  const [id, js, py] = psql(`select e.lesson_id || '~~' || encode(convert_to(e.solution->>'javascript','utf8'),'hex') || '~~' || encode(convert_to(e.solution->>'python','utf8'),'hex') from code_exercises e where e.entry='${entry}'`).split("~~");
  const text = (hex: string) => Buffer.from(hex, "hex").toString("utf8");
  return { url: `/learn/${DSA}/${id}`, javascript: text(js), python: text(py) };
};
const editor = (page: Page) => page.getByRole("textbox", { name: "Your solution" });
const results = (page: Page) => page.getByRole("region", { name: "Test results" });

async function write(page: Page, code: string) {
  await expect(editor(page)).toBeVisible({ timeout: 30_000 });
  // insertText arrives as one paste-like input, so the editor adds no closing brackets or indentation of its own.
  await editor(page).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

test("the lesson page is exactly one screen tall, and only the current module is open", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto(`/learn/${DSA}/${lessonId("Big-O, watched step by step")}`);
  const curriculum = page.getByRole("navigation", { name: "Course curriculum" });
  await expect(curriculum.getByRole("link", { name: /Big-O, watched step by step/ })).toBeVisible();
  await expect(curriculum.locator("details[open]")).toHaveCount(1);
  // Visually hidden labels in the long curriculum once stretched the document to several screens of nothing.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

test("the course home lists every lesson and marks the next one", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto(`/my-learning/${DSA}`);
  const lessons = page.getByRole("region", { name: "Lessons" });
  const next = lessons.getByRole("link", { name: /Up next/ });
  await expect(next).toHaveCount(1);
  expect(await lessons.locator('a[href^="/learn/"]').count()).toBe(Number(psql(`select count(*) from lessons l join courses c on c.id=l.course_id where c.slug='${DSA}'`)));
  const href = await next.getAttribute("href");
  await next.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await page.getByRole("link", { name: /Back to course/ }).click();
  await expect(page).toHaveURL(new RegExp(`/my-learning/${DSA}$`));
});

test("a learner writes code, reads a failure, survives an endless loop and solves the exercise", async ({ page }) => {
  test.setTimeout(120_000);
  const ex = exercise("findPair");
  await login(page, LEARNER);
  await page.goto(ex.url);

  await write(page, "function findPair(nums, target) {\n  console.log('hello');\n  return [];\n}");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(results(page).getByText(/^0 of \d+ tests passed$/)).toBeVisible();
  await expect(results(page).getByText("hello").first()).toBeVisible();

  await write(page, "function findPair() {\n  while (true) {}\n}");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(results(page).getByText(/Stopped after 3 seconds/)).toBeVisible();

  await write(page, "function findPair( {");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(results(page).getByText("Your code couldn't start")).toBeVisible();

  await write(page, ex.javascript);
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(results(page).getByText(/^All \d+ tests passed$/)).toBeVisible();
  await expect(page.getByText("Exercise solved")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Exercise solved")).toBeVisible();
  await expect(editor(page)).toContainText("findPair", { timeout: 30_000 });
});

test("the same exercise runs in Python, and the animation, hints and solution open beside it", async ({ page }) => {
  test.setTimeout(120_000);
  const ex = exercise("findPair");
  await login(page, LEARNER);
  await page.goto(ex.url);
  await page.getByRole("button", { name: "Python" }).click();
  await write(page, ex.python);
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(results(page).getByText(/^All \d+ tests passed$/)).toBeVisible({ timeout: 60_000 });

  await page.getByRole("tab", { name: "Animation" }).click();
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.duration)).toBeGreaterThan(20);
  await page.getByRole("tab", { name: "Hints" }).click();
  await page.getByRole("button", { name: /Show hint 1/ }).click();
  await page.getByRole("tab", { name: "Solution" }).click();
  await page.getByRole("button", { name: "Show the solution" }).click();
  await expect(page.getByRole("tabpanel", { name: "Solution" })).toContainText("def findPair");
});

test("a coding lesson works on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page, LEARNER);
  await page.goto(exercise("findPair").url);
  await expect(editor(page)).toBeVisible({ timeout: 30_000 });
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
  await page.goto("/dashboard");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Calendar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Calendar" })).toBeVisible();
});

test("a question reaches the instructor and the answer comes back", async ({ page, browser }) => {
  const title = `Does the map handle duplicates? ${Date.now()}`;
  await login(page, LEARNER);
  await page.goto(exercise("findPair").url);
  await page.getByRole("button", { name: "Notes and questions" }).click();
  await page.getByRole("tab", { name: "Questions" }).click();
  await page.getByRole("button", { name: "Ask a question" }).click();
  await page.getByLabel("Your question").fill(title);
  await page.getByRole("button", { name: "Post question" }).click();
  await expect(page.getByRole("button", { name: new RegExp(title.replace("?", "\\?")) })).toBeVisible();

  const elena = await openAs(browser, mail("elena.markovic"));
  await elena.page.goto("/studio/questions");
  await elena.page.getByRole("button", { name: new RegExp(title.replace("?", "\\?")) }).click();
  await elena.page.getByLabel("Your reply").fill("Yes, because you check before you store.");
  await elena.page.getByRole("button", { name: "Post reply" }).click();
  // The box empties once the reply is saved. Until then its own text would match, and closing the window would cancel the save.
  await expect(elena.page.getByLabel("Your reply")).toHaveValue("");
  await expect(elena.page.getByText("Yes, because you check before you store.")).toBeVisible();
  await elena.context.close();

  await page.goto("/notifications");
  await page.getByRole("link", { name: /replied to your question/ }).first().click();
  await expect(page).toHaveURL(/panel=questions/);
  await page.getByRole("button", { name: new RegExp(title.replace("?", "\\?")) }).click();
  await expect(page.getByText("Yes, because you check before you store.")).toBeVisible();
});

test("an announcement notifies learners and shows on their course page", async ({ page, browser }) => {
  const title = `Live session on Friday ${Date.now()}`;
  const elena = await openAs(browser, mail("elena.markovic"));
  await elena.page.goto(`/studio/courses/${psql(`select id from courses where slug='${DSA}'`)}/announcements`);
  await elena.page.getByLabel("Title").fill(title);
  await elena.page.getByLabel("Message").fill("We solve two graph problems together.");
  await elena.page.getByRole("button", { name: "Send to learners" }).click();
  await expect(elena.page.getByRole("heading", { name: title })).toBeVisible();
  await elena.context.close();
  await login(page, LEARNER);
  await page.goto("/notifications");
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page).toHaveURL(new RegExp(`/my-learning/${DSA}$`));
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("a finish date typed while the page is still loading is kept", async ({ page }) => {
  await login(page, LEARNER);
  let release = () => {};
  const typed = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await typed;
    await route.continue();
  });
  await page.goto(`/my-learning/${DSA}`, { waitUntil: "commit" });
  const target = new Date(Date.now() + 50 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Finish by").fill(target);
  release();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Save date" }).click();
  await expect(toastText(page, "Finish date saved")).toBeVisible();
  await expect(page.getByLabel("Finish by")).toHaveValue(target);
  await page.getByRole("button", { name: "Remove date" }).click();
  await expect(toastText(page, "Finish date removed")).toBeVisible();
  await expect(page.getByLabel("Finish by")).toHaveValue("");
});

test("finish date, study days, bookmark, notes search and grades", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto(`/my-learning/${DSA}`);
  const target = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Finish by").fill(target);
  await page.getByRole("button", { name: "Save date" }).click();
  await expect(page.getByText(/per study day/)).toBeVisible();

  await page.goto(`/calendar?month=${target.slice(0, 7)}`);
  await expect(page.getByRole("table").getByRole("link", { name: /Finish DSA/ })).toBeVisible();
  await page.getByRole("button", { name: "Tuesday" }).click();
  await expect(page.getByRole("button", { name: "Tuesday" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("table").getByText("Study day").first()).toBeAttached();

  await page.goto(`/learn/${DSA}/${lessonId("Running total")}`);
  await page.getByRole("button", { name: "Bookmark this lesson" }).click();
  await expect(page.getByRole("button", { name: "Remove bookmark" })).toBeVisible();
  await expect.poll(() => psql("select count(*) from bookmarks")).not.toBe("0");
  await page.goto("/saved");
  await expect(page.getByRole("region", { name: "Lessons" }).getByRole("link")).toHaveCount(1);

  await page.goto("/notes?q=100%25zzz");
  await expect(page.getByText("No notes match your search")).toBeVisible();
  await page.goto("/grades");
  await expect(page.getByRole("region", { name: /DSA from Scratch/ }).getByText("Not started").first()).toBeVisible();
});

test("save a course, review one, then leave and rejoin without losing progress", async ({ page }) => {
  await login(page, LEARNER);
  await page.goto("/courses/accessible-interface-design");
  await page.getByRole("button", { name: "Save for later" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await expect.poll(() => psql("select count(*) from saved_courses")).not.toBe("0");
  await page.goto("/saved");
  await expect(page.getByRole("region", { name: "Courses" }).getByRole("link", { name: "Accessible Interface Design" })).toBeVisible();

  await page.goto(`/courses/${DSA}`);
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.getByText("Pick a rating from 1 to 5 stars.")).toBeVisible();
  await page.getByRole("radio", { name: /4 stars/ }).check({ force: true });
  await page.getByLabel("Your review").fill("The animations help a lot.");
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "The animations help a lot." })).toBeVisible();

  const done = () => psql(`select count(*) from lesson_progress p join courses c on c.id=p.course_id join auth.users u on u.id=p.user_id where c.slug='${DSA}' and u.email='${LEARNER}' and p.status='completed'`);
  const before = done();
  await page.goto(`/my-learning/${DSA}`);
  await page.getByRole("button", { name: "Leave course" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave course" }).click();
  await expect(page).toHaveURL(/\/my-learning$/);
  await expect(page.getByRole("link", { name: "DSA from Scratch to Advanced", exact: true })).toHaveCount(0);
  await page.goto(`/courses/${DSA}`);
  await page.getByRole("button", { name: /Enroll/ }).click();
  await expect(page).toHaveURL(/\/learn\//);
  expect(done()).toBe(before);
});

test("an instructor checks a wrong test, corrects it and learners get the new hint", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const id = lessonId("Running total");
  const hint = `Keep one number as you walk. ${Date.now()}`;
  const elena = await openAs(browser, mail("elena.markovic"));
  await elena.page.goto(`/studio/courses/${psql(`select id from courses where slug='${DSA}'`)}/lessons/${id}`);
  const tests = elena.page.getByRole("textbox", { name: /^Tests/ });
  // The editors exist only once the page is interactive; typing earlier would be mixed into the initial value.
  await expect(elena.page.getByRole("textbox", { name: "JavaScript solution" })).toBeVisible({ timeout: 30_000 });
  const original = await tests.inputValue();

  await tests.fill(`${original}\n[[1, 1]] => [9, 9]`);
  await elena.page.getByRole("button", { name: "Check both solutions" }).click();
  await expect(elena.page.getByText(/JavaScript: .*fail/i)).toBeVisible({ timeout: 60_000 });

  await tests.fill(original);
  await elena.page.getByRole("textbox", { name: /^Hints/ }).fill(hint);
  await elena.page.getByRole("button", { name: "Check both solutions" }).click();
  await expect(elena.page.getByText(/JavaScript: all \d+ tests passed/)).toBeVisible({ timeout: 60_000 });
  await expect(elena.page.getByText(/Python: all \d+ tests passed/)).toBeVisible();
  await elena.page.getByRole("button", { name: "Save exercise" }).click();
  await expect.poll(() => psql(`select hints[1] from code_exercises where lesson_id='${id}'`)).toBe(hint);
  await elena.context.close();

  await login(page, LEARNER);
  await page.goto(`/learn/${DSA}/${id}`);
  await page.getByRole("tab", { name: "Hints" }).click();
  await page.getByRole("button", { name: /Show hint 1/ }).click();
  await expect(page.getByText(hint)).toBeVisible();
});
