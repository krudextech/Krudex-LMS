import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publicUrl } from "@/lib/storage";
import { dateFormatter } from "@/lib/format";

// Reads for the roster (PRD P-20) and analytics pages. They read the session, so render callers inside <Suspense>
// (or behind a loading.tsx). RLS limits every row to the course owner or an admin.

export const ROSTER_PAGE_SIZE = 50;
export const ROSTER_SORTS = ["active", "progress", "name"] as const;
export type RosterSort = (typeof ROSTER_SORTS)[number];
export type RosterParams = { q: string; sort: RosterSort; page: number };

export function parseRosterParams(raw: Record<string, string | string[] | undefined>): RosterParams {
  const first = (key: string) => (Array.isArray(raw[key]) ? raw[key][0] : raw[key]);
  return {
    q: (first("q") ?? "").trim().slice(0, 100),
    sort: ROSTER_SORTS.find((s) => s === first("sort")) ?? "active",
    page: Math.max(1, Math.floor(Number(first("page"))) || 1),
  };
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** The course if the signed-in user may manage it (owner or admin); 404 otherwise, like the CSV export. */
async function getManagedCourse(courseId: string) {
  if (!z.uuid().safeParse(courseId).success) notFound();
  const user = await requireUser();
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id, slug, title, instructor_id").eq("id", courseId).maybeSingle();
  if (!course || (course.instructor_id !== user.id && user.role !== "admin")) notFound();
  return { course, supabase };
}

export type RosterLearner = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  enrolledAt: string;
  /** Completed lessons as a percentage of the course's lessons, 0 to 100. */
  progress: number;
  lastActive: string | null;
  /** Average of all quiz attempt scores, matching the CSV export. */
  quizAverage: number | null;
  completedAt: string | null;
  hasStarted: boolean;
};

export async function getRoster(courseId: string, params: RosterParams) {
  const { course, supabase } = await getManagedCourse(courseId);
  // shortcut: loads the whole roster and filters, sorts and pages in memory (PostgREST caps a response at 1,000
  // rows, and progress/last-active are aggregates it cannot sort by); move to an RPC if a course passes ~1,000 learners.
  const [enrollments, lessons, progress, attempts] = await Promise.all([
    supabase.from("enrollments").select("user_id, created_at, completed_at, profiles(full_name, avatar_path)").eq("course_id", courseId),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", courseId),
    supabase.from("lesson_progress").select("user_id, status, updated_at").eq("course_id", courseId),
    supabase.from("quiz_attempts").select("user_id, score").eq("course_id", courseId),
  ]);
  const enrolled = check(enrollments);
  const progressRows = check(progress);
  const attemptRows = check(attempts);
  if (lessons.error) throw new Error(lessons.error.message);
  const lessonCount = lessons.count ?? 0;

  const doneBy = new Map<string, { done: number; last: string }>();
  for (const p of progressRows) {
    const cur = doneBy.get(p.user_id) ?? { done: 0, last: "" };
    if (p.status === "completed") cur.done += 1;
    if (p.updated_at > cur.last) cur.last = p.updated_at;
    doneBy.set(p.user_id, cur);
  }
  const scoresBy = new Map<string, number[]>();
  for (const a of attemptRows) scoresBy.set(a.user_id, [...(scoresBy.get(a.user_id) ?? []), a.score]);

  const all: RosterLearner[] = enrolled.map((e) => {
    const p = doneBy.get(e.user_id);
    const scores = scoresBy.get(e.user_id);
    return {
      userId: e.user_id,
      name: e.profiles?.full_name ?? "Former learner",
      avatarUrl: e.profiles?.avatar_path ? publicUrl("avatars", e.profiles.avatar_path) : null,
      enrolledAt: e.created_at,
      progress: lessonCount ? Math.min(100, Math.round((100 * (p?.done ?? 0)) / lessonCount)) : 0,
      lastActive: p?.last || null,
      quizAverage: scores ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      completedAt: e.completed_at,
      hasStarted: Boolean(p),
    };
  });

  const needle = params.q.toLowerCase();
  const matches = needle ? all.filter((l) => l.name.toLowerCase().includes(needle)) : all;
  const byName = (a: RosterLearner, b: RosterLearner) => a.name.localeCompare(b.name, "en");
  matches.sort((a, b) => {
    if (params.sort === "progress") return b.progress - a.progress || byName(a, b);
    if (params.sort === "active") return (b.lastActive ?? "").localeCompare(a.lastActive ?? "") || byName(a, b);
    return byName(a, b);
  });

  const pageCount = Math.max(1, Math.ceil(matches.length / ROSTER_PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    course,
    learners: matches.slice((page - 1) * ROSTER_PAGE_SIZE, page * ROSTER_PAGE_SIZE),
    total: matches.length,
    enrolledTotal: all.length,
    page,
    pageCount,
  };
}

const rpcSchema = z.object({
  enrolled: z.number(),
  completed: z.number(),
  enrollments_by_week: z.array(z.object({ week: z.string(), count: z.number() })),
  lessons: z.array(z.object({ lesson_id: z.string(), title: z.string(), kind: z.string(), started: z.number(), completed: z.number() })),
  quiz_scores: z.array(z.object({ bucket: z.number(), count: z.number() })),
});

const weekLabel = dateFormatter({ day: "numeric", month: "short", timeZone: "UTC" });
const DAY_MS = 86_400_000;

export type CourseAnalytics = Awaited<ReturnType<typeof getAnalytics>>;

export async function getAnalytics(courseId: string) {
  const { course, supabase } = await getManagedCourse(courseId);
  const since = new Date(Date.now() - 7 * DAY_MS).toISOString();
  const [rpc, attempts, recent] = await Promise.all([
    supabase.rpc("course_analytics", { p_course_id: courseId }),
    supabase.from("quiz_attempts").select("score").eq("course_id", courseId),
    supabase.from("lesson_progress").select("user_id").eq("course_id", courseId).gte("updated_at", since),
  ]);
  if (rpc.error) throw new Error(rpc.error.message);
  const stats = rpcSchema.parse(rpc.data);
  const scores = check(attempts).map((a) => a.score);
  const activeLearners = new Set(check(recent).map((r) => r.user_id)).size;

  // The RPC returns only weeks that had enrollments; fill the last 12 Monday-based weeks (UTC, like date_trunc).
  const now = new Date();
  const thisMonday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const counts = new Map(stats.enrollments_by_week.map((w) => [w.week, w.count]));
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const monday = new Date(thisMonday - (11 - i) * 7 * DAY_MS);
    return { label: weekLabel.format(monday), count: counts.get(monday.toISOString().slice(0, 10)) ?? 0 };
  });

  const buckets = new Map(stats.quiz_scores.map((b) => [b.bucket, b.count]));
  const quizBuckets = Array.from({ length: 10 }, (_, i) => ({
    label: i === 9 ? "90–100" : `${i * 10}–${i * 10 + 9}`,
    count: buckets.get(i * 10) ?? 0,
  }));

  return {
    course,
    enrolled: stats.enrolled,
    completed: stats.completed,
    completionRate: stats.enrolled ? Math.round((100 * stats.completed) / stats.enrolled) : null,
    averageQuizScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    quizAttempts: scores.length,
    activeLearners,
    weeks,
    lessons: stats.lessons.map((l) => ({
      id: l.lesson_id,
      title: l.title,
      completed: l.completed,
      // A learner can finish a preview lesson without enrolling, so cap at 100.
      percent: stats.enrolled ? Math.min(100, Math.round((100 * l.completed) / stats.enrolled)) : 0,
    })),
    quizBuckets,
  };
}
