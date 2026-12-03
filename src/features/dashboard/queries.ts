import type { CourseCardData } from "@/features/catalog/queries";
import type { CurrentUser } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { computeBadges, type BadgeStatus } from "./badges";

// Reads cookies through createClient(), so callers render inside <Suspense> (the route's loading.tsx).

const RECOMMENDED_COUNT = 3;
const RECENT_CERTIFICATES = 3;
const CARD_COLUMNS =
  "id, slug, title, subtitle, level, cover_path, cover_seed, category_slug, category_name, instructor_name, lesson_count, duration_sec, enrollment_count";

export type CourseProgress = {
  courseId: string;
  slug: string;
  title: string;
  status: Database["public"]["Enums"]["course_status"];
  coverPath: string | null;
  coverSeed: number;
  categoryName: string | null;
  enrolledAt: string;
  completedAt: string | null;
  lessonCount: number;
  doneCount: number;
  lastTouchedAt: string;
  /** The lesson "Resume" opens: the last lesson touched if unfinished, else the next unfinished one. Null if no lessons. */
  resumeLesson: { id: string; title: string } | null;
  certificateId: string | null;
};

export type DashboardData = {
  courses: CourseProgress[];
  /** Most recently touched course that is not finished. */
  continueCourse: CourseProgress | null;
  weekly: { minutes: number; goalMin: number | null; /** ISO start of the week the minutes count from. */ weekStart: string };
  recommended: { courses: CourseCardData[]; byInterest: boolean };
  badges: BadgeStatus[];
  certificates: { total: number; recent: { id: string; code: string; issuedAt: string; courseTitle: string }[] };
};

// shortcut: the week starts Monday 00:00 UTC rather than in the learner's time zone; upgrade when profiles store one.
function startOfWeekUtc(now: Date): Date {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day;
}

const fail = (what: string, error: { message: string }): never => {
  throw new Error(`Could not load ${what}: ${error.message}`);
};

export async function getDashboardData(user: CurrentUser): Promise<DashboardData> {
  const supabase = await createClient();
  // Enrollments, progress, certificates and quiz attempts are also visible to a course's instructor and to admins,
  // so every query filters on the user explicitly instead of relying on RLS alone.
  const [enrollmentsQ, progressQ, certificatesQ, perfectQuizQ] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "last_lesson_id, completed_at, created_at, courses(id, slug, title, status, cover_path, cover_seed, categories(name), modules(position, lessons(id, title, position, duration_sec)))",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("lesson_progress")
      .select("lesson_id, course_id, status, updated_at, completed_at, lessons(duration_sec)")
      .eq("user_id", user.id),
    supabase
      .from("certificates")
      .select("id, code, issued_at, course_id, courses(title)")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false }),
    supabase.from("quiz_attempts").select("id").eq("user_id", user.id).eq("score", 100).limit(1),
  ]);
  if (enrollmentsQ.error) fail("your courses", enrollmentsQ.error);
  if (progressQ.error) fail("your progress", progressQ.error);
  if (certificatesQ.error) fail("your certificates", certificatesQ.error);
  if (perfectQuizQ.error) fail("your quiz results", perfectQuizQ.error);

  const now = new Date();
  const progress = progressQ.data ?? [];
  const certificates = certificatesQ.data ?? [];
  const completedIds = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lesson_id));
  const certificateByCourse = new Map(certificates.map((c) => [c.course_id, c.id]));
  const lastActivityByCourse = new Map<string, string>();
  for (const p of progress) {
    const seen = lastActivityByCourse.get(p.course_id);
    if (!seen || p.updated_at > seen) lastActivityByCourse.set(p.course_id, p.updated_at);
  }

  const courses: CourseProgress[] = [];
  for (const e of enrollmentsQ.data ?? []) {
    const c = e.courses;
    if (!c) continue;
    const lessons = [...c.modules]
      .sort((a, b) => a.position - b.position)
      .flatMap((m) => [...m.lessons].sort((a, b) => a.position - b.position));
    const startAt = Math.max(0, lessons.findIndex((l) => l.id === e.last_lesson_id));
    const resume =
      lessons.slice(startAt).find((l) => !completedIds.has(l.id)) ??
      lessons.find((l) => !completedIds.has(l.id)) ??
      lessons[startAt] ??
      null;
    const activity = lastActivityByCourse.get(c.id);
    courses.push({
      courseId: c.id,
      slug: c.slug,
      title: c.title,
      status: c.status,
      coverPath: c.cover_path,
      coverSeed: c.cover_seed,
      categoryName: c.categories?.name ?? null,
      enrolledAt: e.created_at,
      completedAt: e.completed_at,
      lessonCount: lessons.length,
      doneCount: lessons.filter((l) => completedIds.has(l.id)).length,
      lastTouchedAt: activity && activity > e.created_at ? activity : e.created_at,
      resumeLesson: resume && { id: resume.id, title: resume.title },
      certificateId: certificateByCourse.get(c.id) ?? null,
    });
  }

  const continueCourse =
    courses
      .filter((c) => !c.completedAt && c.lessonCount > 0)
      .sort((a, b) => b.lastTouchedAt.localeCompare(a.lastTouchedAt))[0] ?? null;

  const weekStart = startOfWeekUtc(now).toISOString();
  const secondsThisWeek = progress
    .filter((p) => p.status === "completed" && p.completed_at && p.completed_at >= weekStart)
    .reduce((sum, p) => sum + (p.lessons?.duration_sec ?? 0), 0);

  const badges = computeBadges({
    completedLessonCount: completedIds.size,
    activityAt: progress.flatMap((p) => (p.completed_at ? [p.updated_at, p.completed_at] : [p.updated_at])),
    hasPerfectQuiz: (perfectQuizQ.data ?? []).length > 0,
    certificateCount: certificates.length,
    now,
  });

  return {
    courses,
    continueCourse,
    weekly: { minutes: Math.round(secondsThisWeek / 60), goalMin: user.weeklyGoalMin, weekStart },
    recommended: await getRecommended(
      user,
      courses.map((c) => c.courseId),
    ),
    badges,
    certificates: {
      total: certificates.length,
      recent: certificates.slice(0, RECENT_CERTIFICATES).map((c) => ({
        id: c.id,
        code: c.code,
        issuedAt: c.issued_at,
        courseTitle: c.courses?.title ?? "Course",
      })),
    },
  };
}

/** Published courses in the learner's interest categories they are not enrolled in; topped up with the most popular ones. */
async function getRecommended(user: CurrentUser, enrolledIds: string[]): Promise<DashboardData["recommended"]> {
  const supabase = await createClient();
  const pick = async (excluded: string[], categoryIds: string[] | null, limit: number) => {
    let q = supabase.from("course_cards").select(CARD_COLUMNS).eq("status", "published");
    if (categoryIds) q = q.in("category_id", categoryIds);
    // The ids come from our own database (uuids), so interpolating them into the filter is safe.
    if (excluded.length > 0) q = q.not("id", "in", `(${excluded.join(",")})`);
    const { data, error } = await q
      .order("enrollment_count", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error) fail("recommended courses", error);
    return data ?? [];
  };

  const byInterest = user.interests.length > 0 ? await pick(enrolledIds, user.interests, RECOMMENDED_COUNT) : [];
  if (byInterest.length >= RECOMMENDED_COUNT) return { courses: byInterest, byInterest: true };
  const popular = await pick([...enrolledIds, ...byInterest.map((c) => c.id)], null, RECOMMENDED_COUNT - byInterest.length);
  return { courses: [...byInterest, ...popular], byInterest: byInterest.length > 0 };
}
