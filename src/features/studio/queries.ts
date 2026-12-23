import { cache } from "react";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

// Every function reads the session through createClient(), so callers render inside <Suspense> (or a loading.tsx).
// RLS decides what comes back; ownership is also checked in getStudioCourse so another instructor's published course is a 404.

type CourseStatus = Database["public"]["Enums"]["course_status"];
type LessonKind = Database["public"]["Enums"]["lesson_kind"];

export type StudioCourseRow = {
  id: string;
  title: string;
  slug: string;
  status: CourseStatus;
  review_note: string | null;
  cover_path: string | null;
  cover_seed: number;
  enrollment_count: number;
  updated_at: string;
  category_name: string | null;
  lesson_count: number;
};

/** The signed-in instructor's own courses, newest edit first (admins see only their own here too). */
export async function getMyCourses(userId: string): Promise<StudioCourseRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, slug, status, review_note, cover_path, cover_seed, enrollment_count, updated_at, categories(name), lessons(count)")
    .eq("instructor_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Could not load your courses: ${error.message}`);
  return data.map(({ categories, lessons, ...c }) => ({
    ...c,
    category_name: categories?.name ?? null,
    lesson_count: lessons[0]?.count ?? 0,
  }));
}

export async function getCategoryOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, name").order("position");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data;
}

/** The course for the Studio, or null when it doesn't exist or isn't yours (admins may open any). Deduplicated per request. */
export const getStudioCourse = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select("id, title, slug, subtitle, summary, outcomes, category_id, level, status, review_note, cover_path, cover_seed, instructor_id, categories(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data || (data.instructor_id !== user.id && user.role !== "admin")) return null;
  const { categories, ...course } = data;
  return { ...course, category_name: categories?.name ?? null };
});

export type CurriculumLesson = {
  id: string;
  title: string;
  kind: LessonKind;
  durationSec: number;
  isPreview: boolean;
  hasContent: boolean;
};
export type CurriculumModule = { id: string; title: string; lessons: CurriculumLesson[] };

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

export async function getCurriculum(courseId: string): Promise<CurriculumModule[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modules")
    .select(
      "id, title, position, lessons(id, title, kind, duration_sec, is_preview, position, lesson_content(body_md, video_url, video_path), quiz_questions(id), code_exercises!code_exercises_lesson_id_fkey(lesson_id))",
    )
    .eq("course_id", courseId);
  if (error) throw new Error(`Could not load the curriculum: ${error.message}`);
  return data.sort(byPosition).map((m) => ({
    id: m.id,
    title: m.title,
    lessons: m.lessons.sort(byPosition).map((l) => {
      const c = l.lesson_content;
      return {
        id: l.id,
        title: l.title,
        kind: l.kind,
        durationSec: l.duration_sec,
        isPreview: l.is_preview,
        // Same rule as reviewChecklist(): this is what "ready for review" means for a lesson.
        hasContent:
          l.kind === "video" ? Boolean(c?.video_url || c?.video_path)
          : l.kind === "quiz" ? l.quiz_questions.length > 0
          : l.kind === "code" ? Boolean(c?.body_md?.trim() && l.code_exercises)
          : Boolean(c?.body_md?.trim()),
      };
    }),
  }));
}

export type QuizOption = { id: string; text: string };
export type QuizQuestionData = {
  id: string;
  prompt: string;
  kind: "single" | "multi" | "true_false";
  options: QuizOption[];
  correct: string[];
  explanation: string;
};

export async function getLessonEditor(courseId: string, lessonId: string) {
  if (!z.uuid().safeParse(lessonId).success) return null;
  const supabase = await createClient();
  const [lessonRes, outlineRes] = await Promise.all([
    supabase
      .from("lessons")
      .select(
        "id, module_id, title, kind, duration_sec, is_preview, pass_score, max_attempts, due_after_days, lesson_content(body_md, video_url, video_path), lesson_resources(id, name, size_bytes, created_at), quiz_questions(id, prompt, kind, options, explanation, position, quiz_keys(correct_ids)), code_exercises!code_exercises_lesson_id_fkey(*)",
      )
      .eq("id", lessonId)
      .eq("course_id", courseId)
      .maybeSingle(),
    supabase.from("modules").select("position, lessons(id, title, kind, position)").eq("course_id", courseId),
  ]);
  const lesson = lessonRes.data;
  if (!lesson) return null;
  if (outlineRes.error) throw new Error(`Could not load the lesson list: ${outlineRes.error.message}`);

  const outline = outlineRes.data
    .sort(byPosition)
    .flatMap((m) => m.lessons.sort(byPosition).map((l) => ({ id: l.id, title: l.title, kind: l.kind })));
  const index = outline.findIndex((l) => l.id === lesson.id);

  const questions: QuizQuestionData[] = lesson.quiz_questions.sort(byPosition).map((q) => ({
    id: q.id,
    prompt: q.prompt,
    kind: q.kind as QuizQuestionData["kind"],
    options: q.options as QuizOption[],
    correct: q.quiz_keys?.correct_ids ?? [],
    explanation: q.explanation ?? "",
  }));

  return {
    lesson: {
      id: lesson.id,
      moduleId: lesson.module_id,
      title: lesson.title,
      kind: lesson.kind,
      durationMin: Math.round(lesson.duration_sec / 60),
      durationSec: lesson.duration_sec,
      isPreview: lesson.is_preview,
      passScore: lesson.pass_score ?? 70,
      maxAttempts: lesson.max_attempts,
      dueAfterDays: lesson.due_after_days,
      bodyMd: lesson.lesson_content?.body_md ?? "",
      videoUrl: lesson.lesson_content?.video_url ?? null,
      videoPath: lesson.lesson_content?.video_path ?? null,
    },
    resources: lesson.lesson_resources
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((r) => ({ id: r.id, name: r.name, sizeBytes: r.size_bytes })),
    questions,
    exercise: lesson.code_exercises,
    videoLessons: outline.filter((l) => l.kind === "video"),
    prev: index > 0 ? outline[index - 1] : null,
    next: index >= 0 && index < outline.length - 1 ? outline[index + 1] : null,
  };
}
