"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Ctx = { user: CurrentUser; supabase: Awaited<ReturnType<typeof createClient>> };

async function signedIn(): Promise<Ctx | ActionResult<never>> {
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again to keep learning.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so changes can't be saved.");
  return { user, supabase: await createClient() };
}
const isFail = (x: Ctx | ActionResult<never>): x is ActionResult<never> => "ok" in x;

/** Enrolls the user in a published course (idempotent). Returns where to start. */
export async function enroll(courseId: string): Promise<ActionResult<{ firstLessonId: string | null; slug: string }>> {
  if (!z.uuid().safeParse(courseId).success) return fail("VALIDATION", "Unknown course.");
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { user, supabase } = ctx;

  const { error } = await supabase.from("enrollments").insert({ user_id: user.id, course_id: courseId });
  if (error && error.code !== "23505") {
    if (error.code === "42501") return fail("FORBIDDEN", "This course isn't open for enrollment.");
    return fromDbError(error);
  }
  const { data: course } = await supabase
    .from("courses")
    .select("slug, modules(position, lessons(id, position))")
    .eq("id", courseId)
    .single();
  const first = [...(course?.modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((m) => [...m.lessons].sort((a, b) => a.position - b.position))[0];
  revalidatePath("/dashboard");
  return ok({ firstLessonId: first?.id ?? null, slug: course?.slug ?? "" });
}

const progressInput = z.object({ lessonId: z.uuid(), positionSec: z.number().int().min(0).max(24 * 3600) });

/** Saves the video position and marks the lesson as last visited. Called at most every 10 s by the player. */
export async function saveProgress(input: z.input<typeof progressInput>): Promise<ActionResult<null>> {
  const parsed = parse(progressInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { user, supabase } = ctx;
  const { lessonId, positionSec } = parsed.data;

  const { data: lesson } = await supabase.from("lessons").select("course_id").eq("id", lessonId).maybeSingle();
  if (!lesson) return fail("NOT_FOUND", "This lesson no longer exists.");

  // course_id is overwritten by a trigger; the guard trigger keeps completed lessons completed.
  const { error } = await supabase
    .from("lesson_progress")
    .upsert({ user_id: user.id, lesson_id: lessonId, course_id: lesson.course_id, position_sec: positionSec, status: "in_progress" });
  if (error) return fromDbError(error);
  await supabase.from("enrollments").update({ last_lesson_id: lessonId }).eq("user_id", user.id).eq("course_id", lesson.course_id);
  return ok(null);
}

/** Marks a video or article lesson complete. Quizzes complete by passing; assignments by submitting. */
export async function markComplete(lessonId: string): Promise<ActionResult<{ courseCompleted: boolean }>> {
  if (!z.uuid().safeParse(lessonId).success) return fail("VALIDATION", "Unknown lesson.");
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { user, supabase } = ctx;

  const { data: lesson } = await supabase.from("lessons").select("course_id, kind").eq("id", lessonId).maybeSingle();
  if (!lesson) return fail("NOT_FOUND", "This lesson no longer exists.");
  const { error } = await supabase
    .from("lesson_progress")
    .upsert({ user_id: user.id, lesson_id: lessonId, course_id: lesson.course_id, status: "completed" });
  if (error) return fromDbError(error);
  await supabase.from("enrollments").update({ last_lesson_id: lessonId }).eq("user_id", user.id).eq("course_id", lesson.course_id);
  return ok({ courseCompleted: await courseCompleted(supabase, user.id, lesson.course_id) });
}

async function courseCompleted(supabase: Ctx["supabase"], userId: string, courseId: string) {
  const { data } = await supabase.from("enrollments").select("completed_at").eq("user_id", userId).eq("course_id", courseId).maybeSingle();
  return Boolean(data?.completed_at);
}

const noteInput = z.object({
  lessonId: z.uuid(),
  body: z.string().trim().min(1, "Write something first.").max(2000, "Keep notes under 2,000 characters."),
  positionSec: z.number().int().min(0).nullable().optional(),
});

export async function addNote(input: z.input<typeof noteInput>): Promise<ActionResult<{ id: string; createdAt: string }>> {
  const parsed = parse(noteInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { data, error } = await ctx.supabase
    .from("notes")
    .insert({ user_id: ctx.user.id, lesson_id: parsed.data.lessonId, body: parsed.data.body, position_sec: parsed.data.positionSec ?? null })
    .select("id, created_at")
    .single();
  if (error) return fromDbError(error);
  return ok({ id: data.id, createdAt: data.created_at });
}

export async function deleteNote(noteId: string): Promise<ActionResult<null>> {
  if (!z.uuid().safeParse(noteId).success) return fail("VALIDATION", "Unknown note.");
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { error, count } = await ctx.supabase.from("notes").delete({ count: "exact" }).eq("id", noteId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", "That note was already deleted.");
  return ok(null);
}

export type QuizResult = {
  attemptId: string;
  score: number;
  passed: boolean;
  passScore: number;
  correct: number;
  total: number;
  attemptsLeft: number | null;
  results: { questionId: string; correct: boolean; explanation: string | null }[];
  courseCompleted: boolean;
};

const quizInput = z.object({ lessonId: z.uuid(), answers: z.record(z.uuid(), z.array(z.string().max(20)).max(8)) });

/** Grades a quiz attempt inside the database (answer keys never reach the browser). */
export async function submitQuiz(input: z.input<typeof quizInput>): Promise<ActionResult<QuizResult>> {
  const parsed = parse(quizInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { data, error } = await ctx.supabase.rpc("submit_quiz_attempt", { p_lesson_id: parsed.data.lessonId, p_answers: parsed.data.answers });
  if (error) return fromDbError(error);
  const r = data as {
    attempt_id: string; score: number; passed: boolean; pass_score: number; correct: number; total: number;
    attempts_left: number | null; results: { question_id: string; correct: boolean; explanation: string | null }[];
  };
  const { data: lesson } = await ctx.supabase.from("lessons").select("course_id").eq("id", parsed.data.lessonId).single();
  return ok({
    attemptId: r.attempt_id,
    score: r.score,
    passed: r.passed,
    passScore: r.pass_score,
    correct: r.correct,
    total: r.total,
    attemptsLeft: r.attempts_left,
    results: r.results.map((x) => ({ questionId: x.question_id, correct: x.correct, explanation: x.explanation })),
    courseCompleted: r.passed && lesson ? await courseCompleted(ctx.supabase, ctx.user.id, lesson.course_id) : false,
  });
}

const assignmentInput = z
  .object({
    lessonId: z.uuid(),
    bodyText: z.string().trim().max(20000, "Keep your answer under 20,000 characters.").optional(),
    filePath: z.string().max(500).optional(),
  })
  .refine((v) => Boolean(v.bodyText) || Boolean(v.filePath), { message: "Write an answer or attach a file.", path: ["bodyText"] });

/** Creates or updates the learner's submission (until it is graded). Submitting completes the lesson. */
export async function submitAssignment(input: z.input<typeof assignmentInput>): Promise<ActionResult<{ courseCompleted: boolean }>> {
  const parsed = parse(assignmentInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await signedIn();
  if (isFail(ctx)) return ctx;
  const { user, supabase } = ctx;
  const { lessonId, bodyText, filePath } = parsed.data;

  const { data: lesson } = await supabase.from("lessons").select("course_id").eq("id", lessonId).maybeSingle();
  if (!lesson) return fail("NOT_FOUND", "This assignment no longer exists.");
  if (filePath && (!filePath.startsWith(`${lesson.course_id}/${user.id}/`) || filePath.includes(".."))) {
    return fail("VALIDATION", "That file upload doesn't belong to this assignment. Upload it again.");
  }

  const { data: existing } = await supabase.from("submissions").select("id, status").eq("user_id", user.id).eq("lesson_id", lessonId).maybeSingle();
  const row = { body_text: bodyText || null, file_path: filePath || null };
  const { error } = existing
    ? await supabase.from("submissions").update(row).eq("id", existing.id)
    : await supabase.from("submissions").insert({ ...row, user_id: user.id, lesson_id: lessonId, course_id: lesson.course_id });
  if (error) return fromDbError(error);
  await supabase.from("enrollments").update({ last_lesson_id: lessonId }).eq("user_id", user.id).eq("course_id", lesson.course_id);
  return ok({ courseCompleted: await courseCompleted(supabase, user.id, lesson.course_id) });
}
