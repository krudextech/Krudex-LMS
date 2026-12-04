import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { deleteCoursesViaApi } from "../helpers/api";
import { mail, openAs, TINY_PNG, toastText } from "../helpers/session";

// The full loop: approve an instructor, build and submit a course, publish it, learn it, earn and verify the certificate.
test.describe.configure({ mode: "serial" });

const TITLE = "Plain Language for Product Teams";
const ARTICLE = "Why plain language matters";
const VIDEO = "Rewriting a jargon sentence";
const QUIZ = "Check your understanding";
const ARTICLE_BODY = "Plain language helps every reader act on your words the first time they read them.";
const SAMPLE_VIDEO = path.resolve(__dirname, "../../scripts/sample-media/sample-1.mp4");

// The course (and Kenji's certificate for it) is removed afterwards: `pnpm seed` cannot delete an instructor who still owns courses.
test.afterAll(() => deleteCoursesViaApi(mail("ngozi.adebayo"), "plain-language-for-product-teams"));

let courseId = "";
let slug = "";

/** Opens the page of a lesson in the Studio from the curriculum list. */
async function editLesson(page: Page, title: string) {
  await page.getByRole("link", { name: `Edit lesson ${title}` }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Edit lesson" })).toBeVisible();
}

test("an admin approves the pending instructor application", async ({ browser }) => {
  const { page, context } = await openAs(browser, mail("ngozi.adebayo"));
  await page.goto("/admin/applications");
  await page.getByRole("button", { name: "Approve Chiara Bellini" }).click();
  await expect(toastText(page, "Application approved")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve Chiara Bellini" })).toHaveCount(0);
  await context.close();
});

test("the new instructor creates a course from the Studio", async ({ browser }) => {
  const { page, context } = await openAs(browser, mail("chiara.bellini"));

  await page.goto("/studio");
  await expect(page.getByRole("heading", { level: 1, name: "My courses" })).toBeVisible();
  await page.getByRole("link", { name: "Create your first course" }).click();
  await page.getByLabel(/^Course title/).fill(TITLE);
  await page.getByLabel(/^Category/).selectOption({ label: "Writing" });
  await page.getByLabel(/^Level/).selectOption("beginner");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page).toHaveURL(/\/studio\/courses\/[0-9a-f-]{36}\/curriculum$/);
  courseId = /courses\/([0-9a-f-]{36})\//.exec(page.url())![1];
  await context.close();
});

test("the instructor builds the curriculum and submits the course for review", async ({ browser }) => {
  test.setTimeout(240_000);
  expect(courseId, "the course is created by the previous test").toBeTruthy();
  const { page, context } = await openAs(browser, mail("chiara.bellini"));
  await page.goto(`/studio/courses/${courseId}/curriculum`);

  // Curriculum: one module with an article, a video and a quiz.
  await page.getByLabel("New module title").fill("Getting started");
  await page.getByRole("button", { name: "Add module" }).click();
  await expect(toastText(page, "Module added.")).toBeVisible();

  await page.getByRole("button", { name: "Add lesson" }).click();
  for (const [title, kind] of [
    [ARTICLE, "Article"],
    [VIDEO, "Video"],
    [QUIZ, "Quiz"],
  ] as const) {
    await page.getByRole("textbox", { name: "Lesson title" }).fill(title);
    await page.getByRole("combobox", { name: "Type" }).selectOption({ label: kind });
    await page.getByRole("button", { name: "Add lesson", exact: true }).click();
    await expect(page.getByRole("link", { name: `Edit lesson ${title}` })).toBeVisible();
  }
  await page.getByRole("button", { name: "Done" }).click();

  // Article: write Markdown and save.
  await editLesson(page, ARTICLE);
  await page.getByRole("textbox", { name: "Article text" }).fill(`# ${ARTICLE}\n\n${ARTICLE_BODY}\n`);
  await page.getByRole("button", { name: "Save content" }).click();
  await expect(page.getByText("Content saved.")).toBeVisible();

  // Video: upload the sample file and wait until it is the source.
  await page.getByRole("link", { name: "Back to curriculum" }).click();
  await editLesson(page, VIDEO);
  await page.locator("input[type=file]").first().setInputFiles(SAMPLE_VIDEO);
  await expect(toastText(page, "Upload complete")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("uploaded file", { exact: true })).toBeVisible();
  // The lesson's duration comes from the uploaded file (the sample clip is 20 seconds), not a typed estimate.
  await expect(page.getByText("from the uploaded video")).toBeVisible();
  await expect(page.getByText(/^\d+ sec$/).first()).toBeVisible();
  await expect(page.locator("video").first()).toBeVisible();

  // Quiz: one single-choice and one multiple-choice question.
  await page.getByRole("link", { name: "Back to curriculum" }).click();
  await editLesson(page, QUIZ);
  await page.getByRole("spinbutton", { name: "Pass mark (%)" }).fill("50");

  await page.getByRole("button", { name: "Add question" }).click();
  const q1 = page.getByRole("article", { name: "Question 1" });
  await q1.getByRole("textbox", { name: /^Question/ }).fill("Which sentence is in plain language?");
  await q1.getByLabel("Answer 1 text").fill("We shall endeavour to facilitate your onboarding.");
  await q1.getByLabel("Answer 2 text").fill("We will help you get started.");
  await q1.getByRole("radio", { name: "Mark answer 2 as correct" }).check();

  await page.getByRole("button", { name: "Add question" }).click();
  const q2 = page.getByRole("article", { name: "Question 2" });
  await q2.getByRole("textbox", { name: /^Question/ }).fill("Which habits make writing clearer?");
  await q2.getByLabel("Type").selectOption("multi");
  await q2.getByLabel("Answer 1 text").fill("Use short sentences");
  await q2.getByLabel("Answer 2 text").fill("Hide the main point at the end");
  await q2.getByRole("button", { name: "Add answer" }).click();
  await q2.getByLabel("Answer 3 text").fill("Prefer everyday words");
  await q2.getByRole("checkbox", { name: "Mark answer 1 as correct" }).check();
  await q2.getByRole("checkbox", { name: "Mark answer 3 as correct" }).check();

  await page.getByRole("button", { name: "Save quiz" }).click();
  await expect(page.getByText("Quiz saved.")).toBeVisible();

  // Make the first lesson a free preview.
  await page.getByRole("link", { name: "Back to curriculum" }).click();
  // Exact name: the lesson editor just left stays in the DOM hidden (Next keeps recent routes), and its own switch,
  // "Free preview: anyone can watch…", would otherwise match first and never become clickable.
  const preview = page.getByRole("switch", { name: "Free preview", exact: true }).first();
  await preview.check();
  await expect(toastText(page, "Lesson is now a free preview.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Free preview", exact: true }).first()).toBeChecked();

  // Settings: summary, one outcome, cover.
  await page.goto(`/studio/courses/${courseId}/settings`);
  await page.getByRole("textbox", { name: "Summary" }).fill("A short course on writing product documents that every reader understands on the first pass.");
  await page.getByRole("textbox", { name: "Learning outcomes" }).fill("Rewrite a jargon-heavy sentence in plain language");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("All changes saved.")).toBeVisible();
  slug = await page.getByRole("textbox", { name: /^URL/ }).inputValue();
  expect(slug).toMatch(/^plain-language-for-product-teams/);

  await page.locator("input[type=file]").setInputFiles(TINY_PNG);
  await expect(page.getByText("cover.png uploaded.")).toBeVisible();

  // The checklist is clear, so submitting is allowed.
  await expect(page.getByText(/Everything is in place/)).toBeVisible();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Submit for review" }).click();
  await expect(toastText(page, "Submitted for review.")).toBeVisible();
  await expect(page.getByText(/Submitted\. An admin will publish it/)).toBeVisible();
  await context.close();
});

test("an admin publishes the course and the instructor is told it is live", async ({ browser }) => {
  const admin = await openAs(browser, mail("ngozi.adebayo"));
  await admin.page.goto("/admin/courses");
  await admin.page.getByRole("button", { name: `Publish ${TITLE}` }).click();
  await expect(toastText(admin.page, "Course published")).toBeVisible();
  await expect(admin.page.getByRole("button", { name: `Publish ${TITLE}` })).toHaveCount(0);
  await admin.context.close();

  const chiara = await openAs(browser, mail("chiara.bellini"));
  await chiara.page.goto("/notifications");
  await expect(chiara.page.getByRole("link", { name: `${TITLE} is live` })).toBeVisible();
  await chiara.context.close();
});

test("a learner previews, enrolls, finishes the course and the certificate verifies", async ({ browser }) => {
  test.setTimeout(180_000);
  const { page, context } = await openAs(browser, mail("kenji.watanabe"));

  await page.goto(`/courses/${slug}`);
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  await page.getByRole("button", { name: new RegExp(`Preview.*${ARTICLE}`) }).click();
  const preview = page.getByRole("dialog");
  await expect(preview.getByRole("heading", { name: ARTICLE, level: 2 })).toBeVisible();
  await expect(preview.getByText(ARTICLE_BODY)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();

  await page.getByRole("complementary", { name: "Enrollment" }).getByRole("button", { name: /^Enroll/ }).click();
  await expect(page).toHaveURL(new RegExp(`/learn/${slug}/[0-9a-f-]{36}$`));

  // Article: mark complete.
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: ARTICLE })).toBeVisible();
  await main.getByRole("button", { name: "Mark complete" }).click();
  await expect(main.getByText("Lesson complete")).toBeVisible();
  await expect(main.getByText("Completed", { exact: true })).toBeVisible();

  // Video: play and seek past 90% so it completes by itself.
  await main.getByRole("link", { name: "Next lesson" }).click();
  await expect(main.getByRole("heading", { level: 1, name: VIDEO })).toBeVisible();
  const video = page.locator("video");
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(1);
  await video.evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    await v.play().catch(() => {});
    v.currentTime = v.duration * 0.95;
  });
  await expect(main.getByText("Completed", { exact: true })).toBeVisible();

  // Quiz: right answers pass and finish the course.
  await page.getByRole("navigation", { name: "Course curriculum" }).getByRole("link", { name: new RegExp(QUIZ) }).click();
  await expect(main.getByRole("heading", { level: 1, name: QUIZ })).toBeVisible();
  await main.getByRole("radio", { name: "We will help you get started." }).check();
  await main.getByRole("button", { name: "Next question" }).click();
  await main.getByRole("checkbox", { name: "Use short sentences" }).check();
  await main.getByRole("checkbox", { name: "Prefer everyday words" }).check();
  await main.getByRole("button", { name: "Submit answers" }).click();
  // The completion dialog is modal, so it hides the quiz result behind it from the accessibility tree.
  const completion = page.getByRole("dialog");
  await expect(completion.getByRole("heading", { name: `You completed ${TITLE}` })).toBeVisible();
  const certificatePreview = completion.locator("[data-certificate-preview]");
  await expect(certificatePreview).toBeVisible();
  await expect(certificatePreview.locator("[data-split-x]")).toBeVisible();
  await expect(completion.getByRole("link", { name: "View your certificate" })).toBeVisible();

  // The certificate is listed, opens, and verifies for a logged-out visitor.
  await page.getByRole("link", { name: "View your certificate" }).click();
  await expect(page).toHaveURL(/\/certificates$/);
  await page.getByRole("link", { name: TITLE }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Certificate of completion" })).toBeVisible();
  // The certificate is rendered once per breakpoint layout, so both copies carry the same code.
  const code = (await page.locator("dl", { has: page.getByText("Verification code") }).locator("dd").first().textContent())!.trim();
  expect(code).toMatch(/^[0-9A-F]{10}$/i);
  await context.close();

  const visitor = await browser.newContext({ baseURL: "http://localhost:3100" });
  const vp = await visitor.newPage();
  await vp.goto(`/verify/${code}`);
  await expect(vp.getByText("Verified certificate")).toBeVisible();
  await expect(vp.getByRole("heading", { level: 2, name: "Kenji Watanabe" })).toBeVisible();
  await visitor.close();
});
