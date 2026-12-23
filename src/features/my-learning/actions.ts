"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, fromDbError, ok, type ActionResult } from "@/lib/action";
import { activeUser } from "@/lib/active-user";

const isId = (id: string) => z.uuid().safeParse(id).success;

export async function setBookmark(lessonId: string, on: boolean): Promise<ActionResult<null>> {
  if (!isId(lessonId)) return fail("VALIDATION", "Unknown lesson.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const row = { user_id: ctx.user.id, lesson_id: lessonId };
  const { error } = on ? await ctx.supabase.from("bookmarks").insert(row) : await ctx.supabase.from("bookmarks").delete().match(row);
  if (error && error.code !== "23505") return fromDbError(error);
  revalidatePath("/saved");
  return ok(null);
}

export async function setSaved(courseId: string, on: boolean): Promise<ActionResult<null>> {
  if (!isId(courseId)) return fail("VALIDATION", "Unknown course.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const row = { user_id: ctx.user.id, course_id: courseId };
  const { error } = on ? await ctx.supabase.from("saved_courses").insert(row) : await ctx.supabase.from("saved_courses").delete().match(row);
  if (error && error.code !== "23505") return fromDbError(error);
  revalidatePath("/saved");
  return ok(null);
}

/** Leaves an unfinished course. Progress, notes and code stay, so enrolling again continues where the learner stopped. */
export async function leaveCourse(courseId: string): Promise<ActionResult<never>> {
  if (!isId(courseId)) return fail("VALIDATION", "Unknown course.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { error, count } = await ctx.supabase.from("enrollments").delete({ count: "exact" }).eq("user_id", ctx.user.id).eq("course_id", courseId);
  if (error) return fromDbError(error);
  if (!count) return fail("CONFLICT", "You can't leave a course you have finished, so your certificate stays valid.");
  revalidatePath("/", "layout");
  redirect("/my-learning");
}
