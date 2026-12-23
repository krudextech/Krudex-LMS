import type { CurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueDay, isLate, isoDay, lessonsPerDay } from "./schedule";

export type PlanItem = {
  key: string;
  kind: "assignment" | "target";
  day: string;
  title: string;
  courseTitle: string;
  href: string;
  /** Handed in, or the course is finished. */
  done: boolean;
  late: boolean;
};

export type CoursePlan = {
  courseId: string;
  slug: string;
  title: string;
  targetDate: string | null;
  completed: boolean;
  lessonsLeft: number;
  /** Lessons per study day to reach the target; null without a reachable target. */
  perDay: number | null;
};

export type Plan = { today: string; studyDays: number[]; items: PlanItem[]; courses: CoursePlan[] };

/** Everything with a date for this learner. Reads the session, so render inside <Suspense>. */
export async function getPlan(user: CurrentUser): Promise<Plan> {
  const supabase = await createClient();
  // Progress and submissions are also visible to instructors and admins, so filter on the user explicitly.
  const [enrollments, submissions, progress, prefs] = await Promise.all([
    supabase
      .from("enrollments")
      .select("created_at, completed_at, target_date, courses(id, slug, title, lessons(id, title, kind, due_after_days))")
      .eq("user_id", user.id),
    supabase.from("submissions").select("lesson_id, created_at").eq("user_id", user.id),
    supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("status", "completed"),
    supabase.from("profile_private").select("study_days").eq("user_id", user.id).maybeSingle(),
  ]);
  for (const q of [enrollments, submissions, progress, prefs]) if (q.error) throw new Error(`Could not load your plan: ${q.error.message}`);

  const today = isoDay(new Date());
  const studyDays = prefs.data?.study_days ?? [];
  const submitted = new Map(submissions.data!.map((s) => [s.lesson_id, s.created_at]));
  const completed = new Set(progress.data!.map((p) => p.lesson_id));
  const items: PlanItem[] = [];
  const courses: CoursePlan[] = [];

  for (const e of enrollments.data!) {
    const c = e.courses;
    if (!c) continue;
    const lessonsLeft = c.lessons.filter((l) => !completed.has(l.id)).length;
    const finished = Boolean(e.completed_at);
    courses.push({
      courseId: c.id,
      slug: c.slug,
      title: c.title,
      targetDate: e.target_date,
      completed: finished,
      lessonsLeft,
      perDay: e.target_date && !finished ? lessonsPerDay(lessonsLeft, today, e.target_date, studyDays) : null,
    });
    for (const l of c.lessons) {
      if (l.kind !== "assignment" || !l.due_after_days) continue;
      const day = dueDay(e.created_at, l.due_after_days);
      const at = submitted.get(l.id);
      items.push({ key: l.id, kind: "assignment", day, title: l.title, courseTitle: c.title, href: `/learn/${c.slug}/${l.id}`, done: Boolean(at), late: at ? isLate(at, day) : day < today });
    }
    if (e.target_date) {
      items.push({
        key: `target-${c.id}`,
        kind: "target",
        day: e.target_date,
        title: `Finish ${c.title}`,
        courseTitle: c.title,
        href: `/my-learning/${c.slug}`,
        done: finished,
        late: finished ? isLate(e.completed_at!, e.target_date) : e.target_date < today,
      });
    }
  }
  items.sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title));
  return { today, studyDays, items, courses };
}
