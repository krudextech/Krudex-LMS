import path from "node:path";
import { expect, test } from "@playwright/test";
import { login } from "../helpers/login";
import { mail, openAs, psql, TINY_PNG, toastText } from "../helpers/session";

const SQL_COURSE = "sql-for-product-analysts";
const SAMPLE_VIDEO = path.resolve(__dirname, "../../scripts/sample-media/sample-1.mp4");
const DRAFT = "pricing-and-scoping-freelance-design-work";

test("a visitor's message reaches an admin, who marks it answered", async ({ page, browser }) => {
  const text = `The second lesson stays blank on my phone. ${Date.now()}`;
  await page.goto("/");
  await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contact us" })).toBeVisible();

  // A mistake keeps what was typed.
  await page.getByRole("textbox", { name: /^Message/ }).fill(text);
  await page.getByRole("textbox", { name: /^Email/ }).fill("rosa@");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText(/Enter an email address like/)).toBeVisible();
  await expect(page.getByText("Choose what this is about.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Message/ })).toHaveValue(text);

  await page.getByRole("textbox", { name: /^Your name/ }).fill("Rosa Lindqvist");
  await page.getByRole("textbox", { name: /^Email/ }).fill(`rosa+${Date.now()}@example.com`);
  await page.getByRole("combobox", { name: /^What is this about/ }).selectOption({ label: "A course or lesson" });
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();

  const admin = await openAs(browser, mail("ngozi.adebayo"));
  await admin.page.goto("/admin/messages");
  const message = admin.page.getByRole("listitem").filter({ hasText: text });
  await expect(message.getByRole("link", { name: /Reply by email/ })).toHaveAttribute("href", /^mailto:rosa%2B\d+%40example\.com\?subject=/);
  await message.getByRole("button", { name: /Mark as answered/ }).click();
  await expect(toastText(admin.page, "Marked as answered")).toBeVisible();
  await expect(message.getByRole("button", { name: /Reopen/ })).toBeVisible();
  await admin.context.close();
});

test("a suspended learner can reach the contact form, with their details filled in", async ({ page }) => {
  await login(page, mail("zainab.khan"));
  await page.goto("/dashboard");
  await page.getByRole("status").getByRole("link", { name: "contact us" }).click();
  await expect(page.getByRole("textbox", { name: /^Email/ })).toHaveValue(mail("zainab.khan"));
  await page.getByRole("combobox", { name: /^What is this about/ }).selectOption({ label: "My account" });
  await page.getByRole("textbox", { name: /^Message/ }).fill("Why was my account suspended?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("heading", { name: "Message sent" })).toBeVisible();
});

test("search engines find published courses only, with a preview and course facts", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`/courses/${SQL_COURSE}<`);
  expect(sitemap).not.toContain(DRAFT);
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/studio[\s\S]+Sitemap: http/);

  await page.goto(`/courses/${SQL_COURSE}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/courses/${SQL_COURSE}$`));
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /SQL for Product Analysts/);
  const facts = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(facts).toMatchObject({ "@type": "Course", name: "SQL for Product Analysts", provider: { name: "Krudex" } });

  const image = new URL((await page.locator('meta[property="og:image"]').first().getAttribute("content"))!);
  const preview = await request.get(image.pathname + image.search);
  expect(preview.headers()["content-type"]).toBe("image/png");
});

test("replacing or removing a cover deletes the old file", async ({ page }) => {
  const id = psql(`select id from courses where slug='${DRAFT}'`);
  const owner = psql(`select u.email from courses c join auth.users u on u.id=c.instructor_id where c.id='${id}'`);
  const files = () => Number(psql(`select count(*) from storage.objects where bucket_id='covers' and name like '${id}/%'`));
  await login(page, owner);
  await page.goto(`/studio/courses/${id}/settings`);
  // A file chosen before React attaches its handler is ignored.
  await page.waitForLoadState("networkidle");
  for (const name of ["first.png", "second.png"]) {
    await page.locator("input[type=file]").setInputFiles({ ...TINY_PNG, name });
    await expect(page.getByText(`${name} uploaded.`)).toBeVisible();
    await expect.poll(files).toBe(1);
  }
  expect(psql(`select name from storage.objects where bucket_id='covers' and name like '${id}/%'`)).toContain("second.png");
  expect(psql(`select cover_path from courses where id='${id}'`)).toContain("second.png");
  await page.getByRole("button", { name: "Use generated cover" }).click();
  await expect.poll(files).toBe(0);
});

test("deleting a lesson or a draft course deletes its files", async ({ page }) => {
  await login(page, mail("priya.raman"));
  await page.goto("/studio/courses/new");
  await page.getByLabel(/^Course title/).fill("Course To Delete");
  await page.getByLabel(/^Category/).selectOption({ label: "Writing" });
  await page.getByLabel(/^Level/).selectOption("beginner");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page).toHaveURL(/\/studio\/courses\/[0-9a-f-]{36}\/curriculum$/);
  const id = /courses\/([0-9a-f-]{36})\//.exec(page.url())![1];
  const files = () => Number(psql(`select count(*) from storage.objects where bucket_id in ('course-media', 'covers') and name like '${id}/%'`));

  await page.getByLabel("New module title").fill("Only module");
  await page.getByRole("button", { name: "Add module" }).click();
  await page.getByRole("button", { name: "Add lesson" }).click();
  for (const title of ["First clip", "Second clip"]) {
    await page.getByRole("textbox", { name: "Lesson title" }).fill(title);
    await page.getByRole("combobox", { name: "Type" }).selectOption({ label: "Video" });
    await page.getByRole("button", { name: "Add lesson", exact: true }).click();
    await expect(page.getByRole("link", { name: `Edit lesson ${title}` })).toBeVisible();
  }
  for (const title of ["First clip", "Second clip"]) {
    await page.goto(`/studio/courses/${id}/curriculum`);
    await page.getByRole("link", { name: `Edit lesson ${title}` }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Edit lesson" })).toBeVisible();
    await page.locator("input[type=file]").first().setInputFiles(SAMPLE_VIDEO);
    await expect(page.getByText("uploaded file", { exact: true })).toBeVisible({ timeout: 60_000 });
  }
  expect(files()).toBe(2);

  await page.goto(`/studio/courses/${id}/curriculum`);
  await page.getByRole("button", { name: "Delete lesson First clip" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete lesson" }).click();
  await expect(toastText(page, "Lesson deleted.")).toBeVisible();
  await expect.poll(files).toBe(1);

  await page.goto(`/studio/courses/${id}/settings`);
  await page.getByRole("button", { name: "Delete draft" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete draft" }).click();
  await expect(page).toHaveURL(/\/studio$/);
  expect(psql(`select count(*) from courses where id='${id}'`)).toBe("0");
  expect(files()).toBe(0);
});

test("a certificate keeps the name it was issued with", async ({ page }) => {
  const id = psql("select c.id from certificates c join auth.users u on u.id=c.user_id where u.email='kenji.watanabe@example.com' limit 1");
  const rename = async (name: string) => {
    await page.goto("/settings");
    await page.getByRole("textbox", { name: /^Full name/ }).fill(name);
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect.poll(() => psql("select full_name from profiles p join auth.users u on u.id=p.id where u.email='kenji.watanabe@example.com'")).toBe(name);
  };
  await login(page, mail("kenji.watanabe"));
  await rename("Someone Else");
  await page.goto(`/certificates/${id}`);
  await expect(page.getByRole("main").getByText("Kenji Watanabe").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole("main").getByText("Someone Else")).toHaveCount(0);
  await rename("Kenji Watanabe");
});

test("the roster export lists every learner with their progress", async ({ page }) => {
  const id = psql(`select id from courses where slug='${SQL_COURSE}'`);
  await login(page, mail("priya.raman"));
  const res = await page.request.get(`/studio/courses/${id}/students/export`);
  expect(res.ok()).toBe(true);
  const lines = (await res.text()).split("\r\n");
  expect(lines[0]).toBe('"Learner","Enrolled","Progress %","Last active","Quiz average","Completed"');
  expect(lines.length - 1).toBe(Number(psql(`select count(*) from enrollments where course_id='${id}'`)));
  expect(lines.find((l) => l.includes("Amara"))).toMatch(/,"100",/);

  // The page shows the same people, and an out-of-date page number lands on the last page.
  await page.goto(`/studio/courses/${id}/students?page=99`);
  await expect(page.getByRole("heading", { name: `${lines.length - 1} learners` })).toBeVisible();
  await expect(page.getByRole("table").getByText("Amara Okonkwo", { exact: true })).toBeVisible();
});
