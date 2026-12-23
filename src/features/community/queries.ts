import type { CurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Question } from "./actions";

export type StudioQuestion = Question & { courseTitle: string; lessonTitle: string; lessonHref: string };

/** Questions on the instructor's own courses. Unresolved ones come first when `open` is false. */
export async function getStudioQuestions(user: CurrentUser, open: boolean): Promise<StudioQuestion[]> {
  const supabase = await createClient();
  let query = supabase
    .from("questions")
    .select("id, title, body, author_name, resolved, reply_count, created_at, lesson_id, lessons(title), courses!inner(slug, title, instructor_id)")
    .eq("courses.instructor_id", user.id)
    .order("resolved")
    .order("created_at", { ascending: false })
    .limit(100);
  if (open) query = query.eq("resolved", false);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load questions: ${error.message}`);
  return data.map((q) => ({
    id: q.id,
    title: q.title,
    body: q.body,
    authorName: q.author_name,
    resolved: q.resolved,
    replyCount: q.reply_count,
    createdAt: q.created_at,
    canManage: true,
    courseTitle: q.courses.title,
    lessonTitle: q.lessons?.title ?? "Lesson",
    lessonHref: `/learn/${q.courses.slug}/${q.lesson_id}?panel=questions`,
  }));
}

const REVIEWS_SHOWN = 20;

export async function getReviews(courseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("user_id, author_name, rating, body, updated_at")
    .eq("course_id", courseId)
    .order("updated_at", { ascending: false })
    .limit(REVIEWS_SHOWN);
  if (error) throw new Error(`Could not load reviews: ${error.message}`);
  return data;
}

export async function getMyReview(courseId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("rating, body").eq("course_id", courseId).eq("user_id", userId).maybeSingle();
  return data;
}
