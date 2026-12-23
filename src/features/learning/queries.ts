import type { Database } from "@/lib/database.types";
import { getCurrentUser } from "@/lib/auth";
import { dueDay } from "@/features/planner/schedule";
import { createClient } from "@/lib/supabase/server";

type LessonKind = Database["public"]["Enums"]["lesson_kind"];

export type PlayerLesson = {
  id: string;
  title: string;
  kind: LessonKind;
  durationSec: number;
  isPreview: boolean;
  completed: boolean;
};

export type PlayerData = {
  course: { id: string; slug: string; title: string; coverSeed: number; instructorName: string; status: Database["public"]["Enums"]["course_status"] };
  modules: { id: string; title: string; lessons: PlayerLesson[] }[];
  /** Lessons in curriculum order, for prev/next. */
  order: PlayerLesson[];
  lesson: PlayerLesson & { passScore: number | null; maxAttempts: number };
  /** "full": enrolled, owner or admin. "preview": a free preview lesson. "locked": not allowed to see the body. */
  access: "full" | "preview" | "locked";
  enrolled: boolean;
  courseCompleted: boolean;
  content: { bodyMd: string | null; videoUrl: string | null; hasVideoFile: boolean } | null;
  resources: { id: string; name: string; sizeBytes: number }[];
  notes: { id: string; body: string; positionSec: number | null; createdAt: string }[];
  positionSec: number;
  quiz: {
    questions: { id: string; prompt: string; kind: "single" | "multi" | "true_false"; options: { id: string; text: string }[] }[];
    attempts: { id: string; score: number; passed: boolean; createdAt: string }[];
  } | null;
  submission: {
    bodyText: string | null; filePath: string | null; status: "submitted" | "graded";
    grade: number | null; feedback: string | null; gradedAt: string | null; submittedAt: string; updatedAt: string;
  } | null;
  code: CodeExerciseData | null;
  bookmarked: boolean;
  dueDay: string | null;
  progress: { done: number; total: number };
};

export type CodeLanguage = "javascript" | "python";
export type CodeTest = { args: unknown[]; expected: unknown };
export type CodeExerciseData = {
  exercise: { entry: string; argTypes: string[]; returnType: string; compare: string };
  starter: Record<CodeLanguage, string>;
  drafts: Partial<Record<CodeLanguage, string>>;
  /** Most recently edited language, so the editor opens where the learner left off. */
  lastLanguage: CodeLanguage | null;
  tests: CodeTest[];
  hints: string[];
  leetcode: { number: number; title: string; slug: string; difficulty: string } | null;
  /** Lesson whose animation explains the idea. */
  videoLessonId: string | null;
};

/**
 * Everything the course player needs for one lesson. Returns null when the course or lesson does not exist
 * (or is not visible to this user). What the user may see is decided by RLS: gated rows simply come back empty.
 */
export async function getPlayerData(slug: string, lessonId: string): Promise<PlayerData | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, cover_seed, status, instructor_id, profiles!courses_instructor_id_fkey(full_name), modules(id, title, position, lessons(id, title, kind, position, duration_sec, is_preview, pass_score, max_attempts, due_after_days))")
    .eq("slug", slug)
    .maybeSingle();
  if (!course) return null;

  const [{ data: enrollment }, { data: progressRows }] = await Promise.all([
    supabase.from("enrollments").select("completed_at, created_at").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
    supabase.from("lesson_progress").select("lesson_id, status, position_sec").eq("user_id", user.id).eq("course_id", course.id),
  ]);
  const progress = new Map((progressRows ?? []).map((p) => [p.lesson_id, p]));

  const modules = [...course.modules]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({
      id: m.id,
      title: m.title,
      lessons: [...m.lessons]
        .sort((a, b) => a.position - b.position)
        .map((l) => ({
          id: l.id,
          title: l.title,
          kind: l.kind,
          durationSec: l.duration_sec,
          isPreview: l.is_preview,
          completed: progress.get(l.id)?.status === "completed",
          passScore: l.pass_score,
          maxAttempts: l.max_attempts,
          dueAfterDays: l.due_after_days,
        })),
    }));
  const order = modules.flatMap((m) => m.lessons);
  const lesson = order.find((l) => l.id === lessonId);
  if (!lesson) return null;

  const isOwner = course.instructor_id === user.id || user.role === "admin";
  const enrolled = Boolean(enrollment);

  const [{ data: content }, { data: resources }, { data: notes }, quizQ, attempts, submission, exercise, drafts, { data: bookmark }] = await Promise.all([
    supabase.from("lesson_content").select("body_md, video_url, video_path").eq("lesson_id", lessonId).maybeSingle(),
    supabase.from("lesson_resources").select("id, name, size_bytes").eq("lesson_id", lessonId).order("created_at"),
    supabase.from("notes").select("id, body, position_sec, created_at").eq("lesson_id", lessonId).eq("user_id", user.id).order("created_at"),
    lesson.kind === "quiz"
      ? supabase.from("quiz_questions").select("id, prompt, kind, options").eq("lesson_id", lessonId).order("position")
      : Promise.resolve({ data: null }),
    lesson.kind === "quiz"
      ? supabase.from("quiz_attempts").select("id, score, passed, created_at").eq("lesson_id", lessonId).eq("user_id", user.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: null }),
    lesson.kind === "assignment"
      ? supabase.from("submissions").select("body_text, file_path, status, grade, feedback, graded_at, created_at, updated_at").eq("lesson_id", lessonId).eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    lesson.kind === "code"
      ? supabase.from("code_exercises").select("entry, arg_types, return_type, compare, starter, tests, hints, leetcode, video_lesson_id").eq("lesson_id", lessonId).maybeSingle()
      : Promise.resolve({ data: null }),
    lesson.kind === "code"
      ? supabase.from("code_drafts").select("language, code").eq("lesson_id", lessonId).eq("user_id", user.id).order("updated_at", { ascending: false })
      : Promise.resolve({ data: null }),
    supabase.from("bookmarks").select("lesson_id").eq("lesson_id", lessonId).eq("user_id", user.id).maybeSingle(),
  ]);

  const access: PlayerData["access"] = content ? (enrolled || isOwner ? "full" : "preview") : "locked";

  return {
    course: { id: course.id, slug: course.slug, title: course.title, coverSeed: course.cover_seed, status: course.status, instructorName: course.profiles?.full_name ?? "" },
    modules: modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, kind: l.kind, durationSec: l.durationSec, isPreview: l.isPreview, completed: l.completed })),
    })),
    order,
    lesson,
    access,
    enrolled,
    courseCompleted: Boolean(enrollment?.completed_at),
    content: content ? { bodyMd: content.body_md, videoUrl: content.video_url, hasVideoFile: Boolean(content.video_path) } : null,
    resources: (resources ?? []).map((r) => ({ id: r.id, name: r.name, sizeBytes: r.size_bytes })),
    notes: (notes ?? []).map((n) => ({ id: n.id, body: n.body, positionSec: n.position_sec, createdAt: n.created_at })),
    positionSec: progress.get(lessonId)?.position_sec ?? 0,
    quiz:
      lesson.kind === "quiz" && content
        ? {
            questions: (quizQ.data ?? []).map((q) => ({
              id: q.id,
              prompt: q.prompt,
              kind: q.kind as "single" | "multi" | "true_false",
              options: q.options as { id: string; text: string }[],
            })),
            attempts: (attempts.data ?? []).map((a) => ({ id: a.id, score: a.score, passed: a.passed, createdAt: a.created_at })),
          }
        : null,
    submission: submission.data
      ? {
          bodyText: submission.data.body_text,
          filePath: submission.data.file_path,
          status: submission.data.status,
          grade: submission.data.grade,
          feedback: submission.data.feedback,
          gradedAt: submission.data.graded_at,
          submittedAt: submission.data.created_at,
          updatedAt: submission.data.updated_at,
        }
      : null,
    code: exercise.data
      ? {
          exercise: { entry: exercise.data.entry, argTypes: exercise.data.arg_types, returnType: exercise.data.return_type, compare: exercise.data.compare },
          starter: exercise.data.starter as Record<CodeLanguage, string>,
          drafts: Object.fromEntries((drafts.data ?? []).map((d) => [d.language, d.code])),
          lastLanguage: (drafts.data?.[0]?.language as CodeLanguage | undefined) ?? null,
          tests: exercise.data.tests as CodeTest[],
          hints: exercise.data.hints,
          leetcode: exercise.data.leetcode as CodeExerciseData["leetcode"],
          videoLessonId: exercise.data.video_lesson_id,
        }
      : null,
    bookmarked: Boolean(bookmark),
    dueDay: enrollment && lesson.dueAfterDays ? dueDay(enrollment.created_at, lesson.dueAfterDays) : null,
    progress: { done: order.filter((l) => l.completed).length, total: order.length },
  };
}
