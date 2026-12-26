"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, fromDbError, formToObject, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser, isInstructor, type CurrentUser } from "@/lib/auth";
import type { Json } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { listFiles, removeFiles } from "@/features/media/cleanup";
import {
  announcementSchema,
  codeExerciseSchema,
  courseSettingsSchema,
  gradeSchema,
  lessonContentSchema,
  lessonSchema,
  moduleSchema,
  newCourseSchema,
  quizSchema,
  slugify,
} from "./schemas";

type Ctx = { user: CurrentUser; supabase: Awaited<ReturnType<typeof createClient>> };

/** Instructor (or admin) who is not suspended. Ownership of each row is enforced by RLS. */
async function instructor(): Promise<Ctx | ActionResult<never>> {
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (!isInstructor(user)) return fail("FORBIDDEN", "Only instructors can do this. Apply to teach first.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so changes can't be saved.");
  return { user, supabase: await createClient() };
}
const isFail = (x: Ctx | ActionResult<never>): x is ActionResult<never> => "ok" in x;
const studioPaths = (courseId: string) => {
  revalidatePath(`/studio/courses/${courseId}`, "layout");
  revalidatePath("/studio");
};

async function removeLessonFiles(ctx: Ctx, courseId: string, lessonIds: string[]) {
  const files = await Promise.all(lessonIds.map((id) => listFiles(ctx.supabase, "course-media", `${courseId}/${id}`)));
  await removeFiles(ctx.supabase, "course-media", files.flat());
}

export async function createCourse(_prev: unknown, form: FormData): Promise<ActionResult<never>> {
  const input = parse(newCourseSchema, formToObject(form));
  if (!input.ok) return input.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;

  const base = slugify(input.data.title) || "course";
  for (let n = 1; n <= 20; n++) {
    const slug = n === 1 ? base : `${base.slice(0, 76)}-${n}`;
    const { data, error } = await ctx.supabase
      .from("courses")
      .insert({ instructor_id: ctx.user.id, title: input.data.title, slug, category_id: input.data.categoryId, level: input.data.level })
      .select("id")
      .single();
    if (!error) {
      revalidatePath("/studio");
      redirect(`/studio/courses/${data.id}/curriculum`);
    }
    if (error.code !== "23505") return fromDbError(error);
  }
  return fail("CONFLICT", "Couldn't find a free URL for that title. Try a more specific title.");
}

export async function updateCourse(_prev: unknown, form: FormData): Promise<ActionResult<null>> {
  const input = parse(courseSettingsSchema, formToObject(form));
  if (!input.ok) return input.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const d = input.data;
  const { error } = await ctx.supabase
    .from("courses")
    .update({ title: d.title, slug: d.slug, subtitle: d.subtitle || null, summary: d.summary, outcomes: d.outcomes, category_id: d.categoryId, level: d.level })
    .eq("id", d.id)
    .select("id")
    .single();
  if (error) return fromDbError(error, "Another course already uses that URL. Choose a different one.");
  studioPaths(d.id);
  revalidatePath(`/courses/${d.slug}`);
  return ok(null);
}

export async function deleteDraftCourse(courseId: string): Promise<ActionResult<never>> {
  if (!z.uuid().safeParse(courseId).success) return fail("VALIDATION", "Unknown course.");
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const notDraft = fail("FORBIDDEN", "Only drafts can be deleted. Ask an admin to archive a published course.");
  // Storage checks who owns the course, so its files have to go while the course still exists.
  const { data: course } = await ctx.supabase.from("courses").select("status, instructor_id, lessons(id)").eq("id", courseId).maybeSingle();
  if (course?.status !== "draft" || (course.instructor_id !== ctx.user.id && ctx.user.role !== "admin")) return notDraft;
  const media = await Promise.all(course.lessons.map((l) => listFiles(ctx.supabase, "course-media", `${courseId}/${l.id}`)));
  await Promise.all([
    removeFiles(ctx.supabase, "course-media", media.flat()),
    removeFiles(ctx.supabase, "covers", await listFiles(ctx.supabase, "covers", courseId)),
  ]);
  const { error, count } = await ctx.supabase.from("courses").delete({ count: "exact" }).eq("id", courseId);
  if (error) return fromDbError(error);
  if (!count) return notDraft;
  revalidatePath("/studio");
  redirect("/studio");
}

export async function saveModule(input: z.input<typeof moduleSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = parse(moduleSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { courseId, id, title } = parsed.data;

  if (id) {
    const { error } = await ctx.supabase.from("modules").update({ title }).eq("id", id).select("id").single();
    if (error) return fromDbError(error);
    studioPaths(courseId);
    return ok({ id });
  }
  const { data: last } = await ctx.supabase.from("modules").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.supabase
    .from("modules")
    .insert({ course_id: courseId, title, position: (last?.position ?? -1) + 1 })
    .select("id")
    .single();
  if (error) return fromDbError(error);
  studioPaths(courseId);
  return ok({ id: data.id });
}

export async function deleteModule(courseId: string, moduleId: string): Promise<ActionResult<null>> {
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { data: lessons } = await ctx.supabase.from("lessons").select("id").eq("module_id", moduleId).eq("course_id", courseId);
  const { error, count } = await ctx.supabase.from("modules").delete({ count: "exact" }).eq("id", moduleId).eq("course_id", courseId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", "That module was already removed.");
  await removeLessonFiles(ctx, courseId, (lessons ?? []).map((l) => l.id));
  studioPaths(courseId);
  return ok(null);
}

export async function saveLesson(input: z.input<typeof lessonSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = parse(lessonSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { courseId, moduleId, id, title, kind, durationMin, isPreview, dueAfterDays } = parsed.data;
  const fields = {
    title,
    ...(durationMin !== undefined ? { duration_sec: durationMin * 60 } : {}),
    ...(isPreview !== undefined ? { is_preview: isPreview } : {}),
    ...(dueAfterDays !== undefined ? { due_after_days: dueAfterDays } : {}),
  };

  if (id) {
    // kind is fixed after creation: changing it would orphan quiz questions or submissions.
    const { error } = await ctx.supabase.from("lessons").update(fields).eq("id", id).select("id").single();
    if (error) return fromDbError(error);
    studioPaths(courseId);
    return ok({ id });
  }
  const { data: last } = await ctx.supabase.from("lessons").select("position").eq("module_id", moduleId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.supabase
    .from("lessons")
    .insert({ ...fields, module_id: moduleId, course_id: courseId, kind, position: (last?.position ?? -1) + 1, pass_score: kind === "quiz" ? 70 : null })
    .select("id")
    .single();
  if (error) return fromDbError(error);
  const { error: contentError } = await ctx.supabase.from("lesson_content").insert({ lesson_id: data.id });
  if (contentError) return fromDbError(contentError);
  studioPaths(courseId);
  return ok({ id: data.id });
}

export async function deleteLesson(courseId: string, lessonId: string): Promise<ActionResult<null>> {
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { error, count } = await ctx.supabase.from("lessons").delete({ count: "exact" }).eq("id", lessonId).eq("course_id", courseId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", "That lesson was already removed.");
  await removeLessonFiles(ctx, courseId, [lessonId]);
  studioPaths(courseId);
  return ok(null);
}

export async function saveLessonContent(input: z.input<typeof lessonContentSchema>): Promise<ActionResult<null>> {
  const parsed = parse(lessonContentSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { lessonId, bodyMd, videoUrl } = parsed.data;
  const row: { lesson_id: string; body_md?: string | null; video_url?: string | null; video_path?: string | null } = { lesson_id: lessonId };
  if (bodyMd !== undefined) row.body_md = bodyMd || null;
  if (videoUrl !== undefined) {
    row.video_url = videoUrl || null;
    if (videoUrl) row.video_path = null; // a link replaces an uploaded file
  }
  const { data: before } = await ctx.supabase.from("lesson_content").select("video_path").eq("lesson_id", lessonId).maybeSingle();
  const { error } = await ctx.supabase.from("lesson_content").upsert(row);
  if (error) return fromDbError(error);
  if (row.video_path === null) await removeFiles(ctx.supabase, "course-media", [before?.video_path]);
  const { data: lesson } = await ctx.supabase.from("lessons").select("course_id").eq("id", lessonId).single();
  if (lesson) studioPaths(lesson.course_id);
  return ok(null);
}

export async function deleteResource(resourceId: string): Promise<ActionResult<null>> {
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { data, error } = await ctx.supabase.from("lesson_resources").delete().eq("id", resourceId).select("file_path, lesson_id").maybeSingle();
  if (error) return fromDbError(error);
  if (!data) return fail("NOT_FOUND", "That file was already removed.");
  await ctx.supabase.storage.from("course-media").remove([data.file_path]);
  revalidatePath("/studio", "layout");
  return ok(null);
}

export async function reorderCurriculum(courseId: string, modules: { id: string; lessonIds: string[] }[]): Promise<ActionResult<null>> {
  const parsed = z.array(z.object({ id: z.uuid(), lessonIds: z.array(z.uuid()) })).safeParse(modules);
  if (!parsed.success || !z.uuid().safeParse(courseId).success) return fail("VALIDATION", "The new order is malformed. Reload and try again.");
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { error } = await ctx.supabase.rpc("reorder_curriculum", {
    p_course_id: courseId,
    p_modules: parsed.data.map((m) => ({ id: m.id, lesson_ids: m.lessonIds })),
  });
  if (error) return fromDbError(error, "Someone else changed this curriculum. Reload and try again.");
  studioPaths(courseId);
  return ok(null);
}

export async function saveQuiz(input: z.input<typeof quizSchema>): Promise<ActionResult<{ questions: number }>> {
  const parsed = parse(quizSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { lessonId, passScore, maxAttempts, questions } = parsed.data;
  const { data, error } = await ctx.supabase.rpc("save_quiz", {
    p_lesson_id: lessonId,
    p_pass_score: passScore,
    p_max_attempts: maxAttempts,
    p_questions: questions,
  });
  if (error) return fromDbError(error);
  const { data: lesson } = await ctx.supabase.from("lessons").select("course_id").eq("id", lessonId).single();
  if (lesson) studioPaths(lesson.course_id);
  return ok({ questions: data ?? questions.length });
}

export async function saveCodeExercise(input: z.input<typeof codeExerciseSchema>): Promise<ActionResult<null>> {
  const parsed = parse(codeExerciseSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const d = parsed.data;
  const { data: lesson } = await ctx.supabase.from("lessons").select("course_id, kind").eq("id", d.lessonId).maybeSingle();
  if (!lesson || lesson.kind !== "code") return fail("NOT_FOUND", "This coding exercise no longer exists.");
  if (d.videoLessonId) {
    const { data: video } = await ctx.supabase.from("lessons").select("id").eq("id", d.videoLessonId).eq("course_id", lesson.course_id).eq("kind", "video").maybeSingle();
    if (!video) return fail("VALIDATION", "Pick a video lesson from this course.");
  }
  const { error } = await ctx.supabase.from("code_exercises").upsert({
    lesson_id: d.lessonId,
    entry: d.entry,
    arg_types: d.argTypes,
    return_type: d.returnType,
    compare: d.compare,
    starter: d.starter,
    solution: d.solution,
    tests: d.tests as Json[],
    hints: d.hints,
    difficulty: d.difficulty,
    video_lesson_id: d.videoLessonId,
  });
  if (error) return fromDbError(error);
  studioPaths(lesson.course_id);
  return ok(null);
}

export async function postAnnouncement(input: z.input<typeof announcementSchema>): Promise<ActionResult<null>> {
  const parsed = parse(announcementSchema, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { courseId, title, body } = parsed.data;
  const { error } = await ctx.supabase.from("announcements").insert({ course_id: courseId, title, body });
  if (error) return fromDbError(error);
  studioPaths(courseId);
  return ok(null);
}

export async function deleteAnnouncement(courseId: string, id: string): Promise<ActionResult<null>> {
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { error, count } = await ctx.supabase.from("announcements").delete({ count: "exact" }).eq("id", id).eq("course_id", courseId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", "That announcement was already removed.");
  studioPaths(courseId);
  return ok(null);
}

/** What still blocks review (PRD P-18). Empty array = ready. */
export async function reviewChecklist(courseId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("summary, outcomes, modules(title, lessons(title, kind, lesson_content(body_md, video_url, video_path), quiz_questions(id), code_exercises!code_exercises_lesson_id_fkey(lesson_id)))")
    .eq("id", courseId)
    .single();
  if (!course) return ["Course not found."];
  const problems: string[] = [];
  if (!course.summary.trim()) problems.push("Write a course summary.");
  if (course.outcomes.length === 0) problems.push("List at least one learning outcome.");
  if (course.modules.length === 0) problems.push("Add at least one module.");
  for (const m of course.modules) {
    if (m.lessons.length === 0) problems.push(`Add a lesson to the module “${m.title}”.`);
    for (const l of m.lessons) {
      const c = l.lesson_content;
      const ready =
        l.kind === "video" ? Boolean(c?.video_url || c?.video_path)
        : l.kind === "quiz" ? l.quiz_questions.length > 0
        : l.kind === "code" ? Boolean(c?.body_md?.trim() && l.code_exercises)
        : Boolean(c?.body_md?.trim());
      if (!ready) problems.push(`Add content to the lesson “${l.title}”.`);
    }
  }
  return problems;
}

export async function submitForReview(courseId: string): Promise<ActionResult<null>> {
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const problems = await reviewChecklist(courseId);
  if (problems.length) return fail("VALIDATION", `Before submitting: ${problems.join(" ")}`);
  const { error } = await ctx.supabase.from("courses").update({ status: "in_review" }).eq("id", courseId).select("id").single();
  if (error) return fromDbError(error);
  studioPaths(courseId);
  return ok(null);
}

export async function gradeSubmission(_prev: unknown, form: FormData): Promise<ActionResult<null>> {
  const input = parse(gradeSchema, formToObject(form));
  if (!input.ok) return input.result;
  const ctx = await instructor();
  if (isFail(ctx)) return ctx;
  const { error } = await ctx.supabase
    .from("submissions")
    .update({ grade: input.data.grade, feedback: input.data.feedback })
    .eq("id", input.data.submissionId)
    .select("id")
    .single();
  if (error) return fromDbError(error);
  revalidatePath("/studio/grading");
  return ok(null);
}
