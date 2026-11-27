import { expect, test } from "@playwright/test";
import { mail, openAs, psql, toastText } from "../helpers/session";

test.describe.configure({ mode: "serial" });

test("a learner is kept out of the Studio and the admin area", async ({ browser }) => {
  const { page, context } = await openAs(browser, mail("amara.okonkwo"));
  await page.goto("/studio");
  await expect(page.getByRole("heading", { name: "The Studio is for instructors" })).toBeVisible();
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Admins only" })).toBeVisible();
  await context.close();
});

test("a learner who has not enrolled sees the enroll prompt on a locked lesson", async ({ browser }) => {
  const lessonId = psql(
    "select l.id from lessons l join courses c on c.id=l.course_id where c.slug='sql-for-product-analysts' and not l.is_preview order by l.position limit 1",
  );
  const { page, context } = await openAs(browser, mail("daniel.osei"));
  await page.goto(`/learn/sql-for-product-analysts/${lessonId}`);
  await expect(page.getByRole("heading", { name: "Enroll to continue" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("button", { name: /^Enroll/ })).toBeVisible();
  await context.close();
});

test("a suspended learner sees the banner and cannot enroll; restoring clears both", async ({ browser }) => {
  const admin = await openAs(browser, mail("ngozi.adebayo"));
  const users = admin.page;
  const openActions = async () => {
    await users.goto("/admin/users?q=sofia.hernandez");
    await users.getByRole("button", { name: "Actions for Sofía Hernández" }).click();
  };

  await openActions();
  await users.getByRole("menuitem", { name: "Suspend account" }).click();
  await users.getByRole("dialog").getByRole("button", { name: "Suspend account" }).click();
  await expect(toastText(users, "Account suspended")).toBeVisible();

  const sofia = await openAs(browser, mail("sofia.hernandez"));
  await sofia.page.goto("/dashboard");
  await expect(sofia.page.getByRole("status").filter({ hasText: "Your account is suspended" })).toBeVisible();
  await sofia.page.goto("/courses/accessible-interface-design");
  const bar = sofia.page.getByRole("complementary", { name: "Enrollment" });
  await expect(bar.getByRole("button", { name: /^Enroll/ })).toBeDisabled();
  await expect(bar.getByText(/Your account is suspended/)).toBeVisible();

  await openActions();
  await users.getByRole("menuitem", { name: "Restore account" }).click();
  await users.getByRole("dialog").getByRole("button", { name: "Restore account" }).click();
  await expect(toastText(users, "Account restored")).toBeVisible();

  await sofia.page.goto("/courses/accessible-interface-design");
  await expect(sofia.page.getByRole("complementary", { name: "Enrollment" }).getByRole("button", { name: /^Enroll/ })).toBeEnabled();
  await sofia.page.goto("/dashboard");
  await expect(sofia.page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(sofia.page.getByText("Your account is suspended")).toHaveCount(0);
  await sofia.context.close();
  await admin.context.close();
});
