import { expect, test } from "@playwright/test";
import { hasNoHorizontalOverflow, mail, openAs, psql, toastText } from "../helpers/session";

const COURSE = "system-design-faang";
const DRILL = "Design drill: a canteen pre-order app";
const FEEDBACK = "Good estimate of the lunch rush. Next, say what happens when the payment service is down.";
const lessonId = (title: string) => psql(`select l.id from lessons l join courses c on c.id=l.course_id where c.slug='${COURSE}' and l.title='${title}'`);

test("a learner watches a cartoon, solves an exercise and gets a design drill graded by the lecturer", async ({ browser }) => {
  test.setTimeout(150_000);
  const lars = await openAs(browser, mail("lars.eriksson"));
  const { page } = lars;

  await page.goto(`/learn/${COURSE}/${lessonId("Watch: more counters, not faster cashiers")}`);
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.duration), { timeout: 30_000 }).toBeGreaterThan(60);

  const [exerciseId, hex] = psql(
    `select e.lesson_id || '~~' || encode(convert_to(e.solution->>'javascript','utf8'),'hex') from code_exercises e where e.entry='chooseServers'`,
  ).split("~~");
  await page.goto(`/learn/${COURSE}/${exerciseId}`);
  const editor = page.getByRole("textbox", { name: "Your solution" });
  await expect(editor).toBeVisible({ timeout: 30_000 });
  await editor.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(Buffer.from(hex, "hex").toString("utf8"));
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(page.getByText("Exercise solved")).toBeVisible();

  const drillUrl = `/learn/${COURSE}/${lessonId(DRILL)}`;
  await page.goto(drillUrl);
  await page.getByLabel(/^Your answer/).fill("Orders peak between 12:00 and 13:00, so a queue sits between the app and the kitchen screen.");
  await page.getByRole("button", { name: "Submit assignment" }).click();
  await expect(toastText(page, "Submission sent")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await hasNoHorizontalOverflow(page)).toBe(true);

  const elena = await openAs(browser, mail("elena.markovic"));
  await elena.page.goto("/studio/grading");
  await elena.page.getByRole("link", { name: /Lars Eriksson/ }).filter({ hasText: DRILL }).click();
  // The page opens on another submission; typing before the switch is done would be lost.
  await elena.page.waitForURL(/[?&]s=/);
  await expect(elena.page.getByText(/^Orders peak between/)).toBeVisible();
  await elena.page.getByRole("spinbutton", { name: /^Grade \(0 to 100\)/ }).fill("80");
  await elena.page.getByLabel(/^Feedback for Lars Eriksson/).fill(FEEDBACK);
  await elena.page.getByRole("button", { name: "Send grade" }).click();
  await expect(toastText(elena.page, "Grade sent to Lars Eriksson")).toBeVisible();
  await elena.context.close();

  await page.goto(drillUrl);
  await expect(page.getByText("80/100")).toBeVisible();
  await expect(page.getByText(FEEDBACK)).toBeVisible();
  await lars.context.close();
});
