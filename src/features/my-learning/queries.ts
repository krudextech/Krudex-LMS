import { CARD_COLUMNS, type CourseCardData } from "@/features/catalog/queries";
import { dueDay, isLate } from "@/features/planner/schedule";
import type { CurrentUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

// Everything here reads the session, so render callers inside <Suspense>. Several tables are also readable by
// instructors and admins, so every query filters on the user explicitly.

function check<T>(what: string, res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Could not load ${what}: ${res.error.message}`);
  return res.data as T;
}

export type GradeRow = {
  lessonId: string;
  title: string;
  kind: "quiz" | "assignment";
  /** Best quiz score or the assignment's grade; null until there is one. */
  score: number | null;
  state: "todo" | "passed" | "failed" | "waiting" | "graded";
  attempts: number;
  late: boolean;
  feedback: string | null;
};
export type CourseGrades = { slug: string; title: string; average: number | null; rows: GradeRow[] };

export async function getGrades(user: CurrentUser): Promise<CourseGrades[]> {
  const supabase = await createClient();
  const [enrollments, attempts, submissions] = await Promise.all([
    supabase
      .from("enrollments")
      .select("created_at, courses(slug, title, modules(position, lessons(id, title, kind, position, due_after_days)))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("quiz_attempts").select("lesson_id, score, passed").eq("user_id", user.id),
    supabase.from("submissions").select("lesson_id, status, grade, feedback, created_at").eq("user_id", user.id),
  ]);
  const allAttempts = check("your quiz results", attempts);
  const work = new Map(check("your assignments", submissions).map((s) => [s.lesson_id, s]));

  return check("your courses", enrollments).flatMap((e) => {
    const c = e.courses;
    if (!c) return [];
    const lessons = [...c.modules].sort((a, b) => a.position - b.position).flatMap((m) => [...m.lessons].sort((a, b) => a.position - b.position));
    const rows = lessons.flatMap((l): GradeRow[] => {
      if (l.kind === "quiz") {
        const mine = allAttempts.filter((a) => a.lesson_id === l.id);
        const passed = mine.some((a) => a.passed);
        return [{ lessonId: l.id, title: l.title, kind: "quiz", score: mine.length ? Math.max(...mine.map((a) => a.score)) : null, state: !mine.length ? "todo" : passed ? "passed" : "failed", attempts: mine.length, late: false, feedback: null }];
      }
      if (l.kind === "assignment") {
        const s = work.get(l.id);
        const late = Boolean(s && l.due_after_days && isLate(s.created_at, dueDay(e.created_at, l.due_after_days)));
        return [{ lessonId: l.id, title: l.title, kind: "assignment", score: s?.grade ?? null, state: !s ? "todo" : s.grade === null ? "waiting" : "graded", attempts: s ? 1 : 0, late, feedback: s?.feedback ?? null }];
      }
      return [];
    });
    if (rows.length === 0) return [];
    const scores = rows.flatMap((r) => (r.score === null ? [] : [r.score]));
    return [{ slug: c.slug, title: c.title, average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null, rows }];
  });
}

const NOTES_LIMIT = 200;

export async function searchNotes(user: CurrentUser, q: string) {
  const supabase = await createClient();
  let query = supabase
    .from("notes")
    .select("id, body, position_sec, created_at, lessons(id, title, courses(slug, title))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(NOTES_LIMIT);
  // % and _ are wildcards in LIKE; escape them so they match literally.
  if (q) query = query.ilike("body", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  return check("your notes", await query).flatMap((n) =>
    n.lessons?.courses
      ? [{ id: n.id, body: n.body, positionSec: n.position_sec, createdAt: n.created_at, lessonTitle: n.lessons.title, courseTitle: n.lessons.courses.title, href: `/learn/${n.lessons.courses.slug}/${n.lessons.id}` }]
      : [],
  );
}

export async function getSaved(user: CurrentUser) {
  const supabase = await createClient();
  const [saved, bookmarks] = await Promise.all([
    supabase.from("saved_courses").select("course_id").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("bookmarks").select("lessons(id, title, kind, courses(slug, title))").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  const ids = check("your saved courses", saved).map((s) => s.course_id);
  let courses: CourseCardData[] = [];
  if (ids.length) {
    const cards = check("your saved courses", await supabase.from("course_cards").select(CARD_COLUMNS).in("id", ids).eq("status", "published"));
    courses = [...cards].sort((a, b) => ids.indexOf(a.id!) - ids.indexOf(b.id!));
  }
  return {
    courses,
    lessons: check("your bookmarks", bookmarks).flatMap(({ lessons: l }) => (l?.courses ? [{ id: l.id, title: l.title, kind: l.kind, courseTitle: l.courses.title, href: `/learn/${l.courses.slug}/${l.id}` }] : [])),
  };
}

export async function isSaved(user: CurrentUser, courseId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("saved_courses").select("course_id").eq("user_id", user.id).eq("course_id", courseId).maybeSingle();
  return Boolean(data);
}

export type OutlineLesson = { id: string; title: string; kind: Database["public"]["Enums"]["lesson_kind"]; durationSec: number; done: boolean };
export type OutlineModule = { id: string; title: string; lessons: OutlineLesson[] };

/** A course's modules and lessons in order, with this learner's completions. */
export async function getOutline(user: CurrentUser, courseId: string): Promise<OutlineModule[]> {
  const supabase = await createClient();
  const [modules, progress] = await Promise.all([
    supabase.from("modules").select("id, title, position, lessons(id, title, kind, position, duration_sec)").eq("course_id", courseId).order("position"),
    supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("course_id", courseId).eq("status", "completed"),
  ]);
  const done = new Set(check("your progress", progress).map((p) => p.lesson_id));
  return check("the lessons", modules).map((m) => ({
    id: m.id,
    title: m.title,
    lessons: [...m.lessons]
      .sort((a, b) => a.position - b.position)
      .map((l) => ({ id: l.id, title: l.title, kind: l.kind, durationSec: l.duration_sec, done: done.has(l.id) })),
  }));
}

export async function getAnnouncements(courseId: string) {
  const supabase = await createClient();
  return check("announcements", await supabase.from("announcements").select("id, title, body, created_at").eq("course_id", courseId).order("created_at", { ascending: false }).limit(50));
}
