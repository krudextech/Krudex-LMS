import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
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

type RosterRow = Database["public"]["Functions"]["course_roster"]["Returns"][number];

/** The generated type marks every returned column as present, but these three are null for a learner who has not begun. */
const toLearner = (r: RosterRow): RosterLearner => ({
  userId: r.user_id,
  name: r.full_name,
  avatarUrl: r.avatar_path ? publicUrl("avatars", r.avatar_path) : null,
  enrolledAt: r.enrolled_at,
  progress: r.progress,
  lastActive: r.last_active,
  quizAverage: r.quiz_average,
  completedAt: r.completed_at,
  hasStarted: Boolean(r.last_active),
});

export async function getRoster(courseId: string, params: RosterParams) {
  const { course, supabase } = await getManagedCourse(courseId);
  const fetchPage = async (page: number) =>
    check(
      await supabase.rpc("course_roster", {
        p_course_id: courseId,
        p_search: params.q,
        p_sort: params.sort,
        p_limit: ROSTER_PAGE_SIZE,
        p_offset: (page - 1) * ROSTER_PAGE_SIZE,
      }),
    );
  const [enrolled, requested] = await Promise.all([
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", courseId),
    fetchPage(params.page),
  ]);
  if (enrolled.error) throw new Error(enrolled.error.message);

  // The count comes with the rows, so a page past the end (an old or hand-edited URL) has none: show the last page.
  let page = params.page;
  let rows = requested;
  if (rows.length === 0 && page > 1) {
    page = 1;
    rows = await fetchPage(1);
    const last = Math.ceil((rows[0]?.total_count ?? 0) / ROSTER_PAGE_SIZE);
    if (last > 1) {
      page = last;
      rows = await fetchPage(last);
    }
  }
  const total = rows[0]?.total_count ?? 0;

  return {
    course,
    learners: rows.map(toLearner),
    total,
    enrolledTotal: enrolled.count ?? 0,
    page,
    pageCount: Math.max(1, Math.ceil(total / ROSTER_PAGE_SIZE)),
  };
}

const rpcSchema = z.object({
  enrolled: z.number(),
  completed: z.number(),
  active_7d: z.number(),
  quiz_average: z.number().nullable(),
  enrollments_by_week: z.array(z.object({ week: z.string(), count: z.number() })),
  lessons: z.array(z.object({ lesson_id: z.string(), title: z.string(), kind: z.string(), started: z.number(), completed: z.number() })),
  quiz_scores: z.array(z.object({ bucket: z.number(), count: z.number() })),
});

const weekLabel = dateFormatter({ day: "numeric", month: "short", timeZone: "UTC" });
const DAY_MS = 86_400_000;

export type CourseAnalytics = Awaited<ReturnType<typeof getAnalytics>>;

export async function getAnalytics(courseId: string) {
  const { course, supabase } = await getManagedCourse(courseId);
  const stats = rpcSchema.parse(check(await supabase.rpc("course_analytics", { p_course_id: courseId })));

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
    averageQuizScore: stats.quiz_average,
    quizAttempts: stats.quiz_scores.reduce((sum, b) => sum + b.count, 0),
    activeLearners: stats.active_7d,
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
