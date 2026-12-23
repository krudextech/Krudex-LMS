"use server";

import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CodeLanguage } from "@/features/learning/queries";

const draftInput = z.object({
  lessonId: z.uuid(),
  language: z.enum(["javascript", "python"]),
  code: z.string().max(50_000, "Keep your code under 50,000 characters."),
  solved: z.boolean(),
});

/** Saves the learner's code. `solved` completes the lesson; code runs in the browser, so the pass is self-reported. */
export async function saveCode(input: z.input<typeof draftInput>): Promise<ActionResult<{ courseCompleted: boolean }>> {
  const parsed = parse(draftInput, input);
  if (!parsed.ok) return parsed.result;
  const { lessonId, language, code, solved } = parsed.data;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again to keep your code.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so your code can't be saved.");
  const supabase = await createClient();

  const { data: lesson } = await supabase.from("lessons").select("course_id").eq("id", lessonId).maybeSingle();
  if (!lesson) return fail("NOT_FOUND", "This exercise no longer exists.");
  const { error } = await supabase.from("code_drafts").upsert({
    user_id: user.id,
    lesson_id: lessonId,
    course_id: lesson.course_id,
    language,
    code,
    // A database trigger keeps the first solved time when this is null.
    solved_at: solved ? new Date().toISOString() : null,
  });
  if (error) return fromDbError(error);
  if (!solved) return ok({ courseCompleted: false });
  const { data } = await supabase.from("enrollments").select("completed_at").eq("user_id", user.id).eq("course_id", lesson.course_id).maybeSingle();
  return ok({ courseCompleted: Boolean(data?.completed_at) });
}

/** The reference solution, loaded only when the learner asks for it. */
export async function getSolution(lessonId: string): Promise<ActionResult<Record<CodeLanguage, string>>> {
  if (!z.uuid().safeParse(lessonId).success) return fail("VALIDATION", "Unknown exercise.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("code_exercises").select("solution").eq("lesson_id", lessonId).maybeSingle();
  if (error) return fromDbError(error);
  if (!data) return fail("NOT_FOUND", "There is no solution for this exercise.");
  return ok(data.solution as Record<CodeLanguage, string>);
}
