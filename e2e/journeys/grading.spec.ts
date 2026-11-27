import { expect, test } from "@playwright/test";
import { mail, openAs, psql, toastText } from "../helpers/session";

test.describe.configure({ mode: "serial" });

const SQL = "sql-for-product-analysts";
const FEEDBACK = "Clear CTE structure and a correct activation definition. Next time, state the cohort window up front.";

test("an instructor grades a capstone and the learner sees the grade", async ({ browser }) => {
  const priya = await openAs(browser, mail("priya.raman"));
  const { page } = priya;

  await page.goto("/studio/grading");
  await expect(page.getByRole("heading", { level: 1, name: "Grading" })).toBeVisible();
  const ungradedTab = page.getByRole("link", { name: /^Ungraded \(\d+\)$/ });
  const before = Number(/\((\d+)\)/.exec((await ungradedTab.textContent()) ?? "")![1]);
  expect(before).toBeGreaterThan(0);

  await page.getByRole("link", { name: /Kenji Watanabe/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Kenji Watanabe" })).toBeVisible();
  await expect(page.getByText(/Capstone: did January signups activate/).first()).toBeVisible();

  // Sending with no grade is blocked by the form's required field.
  const grade = page.getByRole("spinbutton", { name: /^Grade \(0 to 100\)/ });
  await page.getByRole("button", { name: "Send grade" }).click();
  // The form uses noValidate, so the server's message is shown (a blank grade must never be stored as 0).
  await expect(page.getByText("Enter a grade from 0 to 100.")).toBeVisible();
  await expect(toastText(page, /Grade sent to/)).toHaveCount(0);

  await grade.fill("85");
  await page.getByLabel(/^Feedback for Kenji Watanabe/).fill(FEEDBACK);
  await page.getByRole("button", { name: "Send grade" }).click();
  await expect(toastText(page, "Grade sent to Kenji Watanabe")).toBeVisible();
  await expect(page.getByRole("link", { name: `Ungraded (${before - 1})` })).toBeVisible();
  await expect(page.getByRole("link", { name: /Kenji Watanabe/ })).toHaveCount(0);
  await priya.context.close();

  const kenji = await openAs(browser, mail("kenji.watanabe"));
  await kenji.page.goto("/notifications");
  await expect(kenji.page.getByRole("link", { name: "Your assignment was graded" }).first()).toBeVisible();

  const lessonId = psql(
    `select l.id from lessons l join courses c on c.id=l.course_id where c.slug='${SQL}' and l.kind='assignment' order by l.position limit 1`,
  );
  await kenji.page.goto(`/learn/${SQL}/${lessonId}`);
  await expect(kenji.page.getByText("85/100")).toBeVisible();
  await expect(kenji.page.getByText(FEEDBACK)).toBeVisible();
  await kenji.context.close();
});
