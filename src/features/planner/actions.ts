"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, type ActionResult } from "@/lib/action";
import { activeUser } from "@/lib/active-user";
import { isoDay } from "./schedule";

const refresh = () => {
  for (const path of ["/dashboard", "/calendar", "/my-learning"]) revalidatePath(path, "layout");
};

/** Sets or clears (null) the learner's own finish date for a course. */
export async function setTargetDate(courseId: string, date: string | null): Promise<ActionResult<null>> {
  if (!z.uuid().safeParse(courseId).success) return fail("VALIDATION", "Unknown course.");
  if (date !== null && !z.iso.date().safeParse(date).success) return fail("VALIDATION", "Pick a valid date.");
  if (date !== null && date < isoDay(new Date())) return fail("VALIDATION", "Pick today or a later date.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase.from("enrollments").update({ target_date: date }).eq("user_id", ctx.user.id).eq("course_id", courseId).select("id").maybeSingle();
  if (error) return fromDbError(error);
  if (!data) return fail("NOT_FOUND", "You aren't enrolled in this course.");
  refresh();
  return ok(null);
}

const daysInput = z.array(z.number().int().min(1).max(7)).max(7);

/** ISO weekdays, Monday = 1. An empty list means "any day". */
export async function setStudyDays(days: number[]): Promise<ActionResult<null>> {
  const parsed = daysInput.safeParse(days);
  if (!parsed.success) return fail("VALIDATION", "Pick days of the week.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase
    .from("profile_private")
    .update({ study_days: [...new Set(parsed.data)].sort() })
    .eq("user_id", ctx.user.id)
    .select("user_id")
    .maybeSingle();
  if (error) return fromDbError(error);
  if (!data) return fail("NOT_FOUND", "We couldn't find your settings. Log in again.");
  refresh();
  return ok(null);
}
