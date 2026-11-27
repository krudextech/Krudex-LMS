import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { publicUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

// Reads for the grading queue (PRD P-19). They read the session, so render callers behind loading.tsx or <Suspense>.

export const QUEUE_LIMIT = 100;
export const GRADED_LIMIT = 50;
export type GradingView = "queue" | "graded";

export type GradingParams = { course?: string; view: GradingView; selected?: string };

export function parseGradingParams(raw: Record<string, string | string[] | undefined>): GradingParams {
  const first = (key: string) => (Array.isArray(raw[key]) ? raw[key][0] : raw[key]);
  const id = (key: string) => {
    const v = z.uuid().safeParse(first(key));
    return v.success ? v.data : undefined;
  };
  return { course: id("course"), view: first("view") === "graded" ? "graded" : "queue", selected: id("s") };
}

type Person = { name: string; avatarUrl: string | null };
const person = (p: { full_name: string; avatar_path: string | null } | null): Person => ({
  name: p?.full_name ?? "Former learner",
  avatarUrl: p?.avatar_path ? publicUrl("avatars", p.avatar_path) : null,
});

export type QueueItem = {
  id: string;
  learner: Person;
  courseTitle: string;
  lessonTitle: string;
  submittedAt: string;
  grade: number | null;
  gradedAt: string | null;
};

/** Submissions across the signed-in instructor's own courses: ungraded oldest first, or the 50 most recently graded. */
export async function getGradingQueue({ course, view }: GradingParams) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, title")
    .eq("instructor_id", user.id)
    .order("title");
  if (coursesError) throw new Error(coursesError.message);

  const titles = new Map(courses.map((c) => [c.id, c.title]));
  const scope = course && titles.has(course) ? [course] : courses.map((c) => c.id);
  if (scope.length === 0) return { courses, items: [] as QueueItem[], ungradedTotal: 0 };

  const select = "id, course_id, created_at, grade, graded_at, profiles!submissions_user_id_fkey(full_name, avatar_path), lessons(title)";
  const base = supabase.from("submissions").select(select).in("course_id", scope);
  const [list, count] = await Promise.all([
    view === "queue"
      ? base.eq("status", "submitted").order("created_at", { ascending: true }).limit(QUEUE_LIMIT)
      : base.eq("status", "graded").order("graded_at", { ascending: false }).limit(GRADED_LIMIT),
    supabase.from("submissions").select("id", { count: "exact", head: true }).in("course_id", scope).eq("status", "submitted"),
  ]);
  if (list.error) throw new Error(list.error.message);
  if (count.error) throw new Error(count.error.message);

  const items: QueueItem[] = list.data.map((s) => ({
    id: s.id,
    learner: person(s.profiles),
    courseTitle: titles.get(s.course_id) ?? "Course",
    lessonTitle: s.lessons?.title ?? "Assignment",
    submittedAt: s.created_at,
    grade: s.grade,
    gradedAt: s.graded_at,
  }));
  return { courses, items, ungradedTotal: count.count ?? 0 };
}

export async function getSubmission(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select(
      "id, course_id, body_text, file_path, status, grade, feedback, created_at, graded_at, profiles!submissions_user_id_fkey(full_name, avatar_path), lessons(title, lesson_content(body_md))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { data: course } = await supabase.from("courses").select("title").eq("id", data.course_id).maybeSingle();

  return {
    id: data.id,
    learner: person(data.profiles),
    courseTitle: course?.title ?? "Course",
    lessonTitle: data.lessons?.title ?? "Assignment",
    brief: data.lessons?.lesson_content?.body_md?.trim() || null,
    bodyText: data.body_text,
    fileName: data.file_path ? (data.file_path.split("/").pop() ?? "Attached file") : null,
    status: data.status,
    grade: data.grade,
    feedback: data.feedback,
    submittedAt: data.created_at,
    gradedAt: data.graded_at,
  };
}
