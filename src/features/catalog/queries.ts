import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { LENGTH_BUCKETS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { toSearchQuery } from "./search-query";
import { PAGE_SIZE, certificateCode, type CatalogFilters } from "./schemas";

// Reads cookies through createClient(), so every caller renders inside <Suspense>.

type CardRow = Database["public"]["Views"]["course_cards"]["Row"];

export const CARD_COLUMNS =
  "id, slug, title, subtitle, level, cover_path, cover_seed, category_slug, category_name, instructor_name, lesson_count, duration_sec, enrollment_count, rating_avg, rating_count";

export type CourseCardData = Pick<
  CardRow,
  | "id" | "slug" | "title" | "subtitle" | "level" | "cover_path" | "cover_seed" | "category_slug" | "category_name"
  | "instructor_name" | "lesson_count" | "duration_sec" | "enrollment_count" | "rating_avg" | "rating_count"
>;

export async function getCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("slug, name, glyph").order("position");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data;
}

/** Categories that have at least one published course, with that count. */
export async function getFeaturedCategories(limit = 6) {
  const supabase = await createClient();
  const [categories, cards] = await Promise.all([
    getCategories(),
    supabase
      .from("course_cards")
      .select("category_slug, title, cover_path, cover_seed")
      .eq("status", "published")
      .order("enrollment_count", { ascending: false })
      .order("title"),
  ]);
  if (cards.error) throw new Error(`Could not count courses: ${cards.error.message}`);
  const counts = new Map<string, number>();
  // Rows come most-enrolled first, so the first row per category is its preview.
  const previews = new Map<string, { title: string; coverPath: string | null; coverSeed: number }>();
  for (const { category_slug, title, cover_path, cover_seed } of cards.data) {
    if (!category_slug) continue;
    counts.set(category_slug, (counts.get(category_slug) ?? 0) + 1);
    if (!previews.has(category_slug)) previews.set(category_slug, { title, coverPath: cover_path, coverSeed: cover_seed });
  }
  return categories
    .filter((c) => previews.has(c.slug))
    .map((c) => ({ ...c, courseCount: counts.get(c.slug)!, preview: previews.get(c.slug)! }))
    .slice(0, limit);
}

export async function getPopularCourses(limit = 3): Promise<CourseCardData[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_cards")
    .select(CARD_COLUMNS)
    .eq("status", "published")
    .order("enrollment_count", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load popular courses: ${error.message}`);
  return data;
}

/** The published course with the most coding exercises, or null when none has any. */
export async function getCodingCourse() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("lessons").select("course_id, courses!inner(slug, title, status)").eq("kind", "code").eq("courses.status", "published");
  if (error) throw new Error(`Could not load the coding course: ${error.message}`);
  const byCourse = new Map<string, { slug: string; title: string; exercises: number }>();
  for (const { course_id, courses } of data) {
    const seen = byCourse.get(course_id) ?? { slug: courses.slug, title: courses.title, exercises: 0 };
    seen.exercises++;
    byCourse.set(course_id, seen);
  }
  return [...byCourse.values()].sort((a, b) => b.exercises - a.exercises)[0] ?? null;
}

/** Slugs of every published course, for the sitemap. The API returns at most 1,000 rows per request. */
export async function listPublishedSlugs(): Promise<string[]> {
  const supabase = await createClient();
  const slugs: string[] = [];
  for (;;) {
    const { data, error } = await supabase.from("courses").select("slug").eq("status", "published").order("slug").range(slugs.length, slugs.length + 999);
    if (error) throw new Error(`Could not list courses: ${error.message}`);
    slugs.push(...data.map((c) => c.slug));
    if (data.length < 1000) return slugs;
  }
}

export type CatalogPage = { courses: CourseCardData[]; total: number; pageCount: number; outOfRange: boolean };

export async function searchCourses(f: CatalogFilters): Promise<CatalogPage> {
  const supabase = await createClient();
  // RLS would hide other people's drafts from visitors, but instructors and admins can see them, so filter explicitly.
  let query = supabase.from("course_cards").select(CARD_COLUMNS, { count: "exact" }).eq("status", "published");
  if (f.q) {
    const { query: words, type } = toSearchQuery(f.q);
    query = query.textSearch("search", words, { type, config: "english" });
  }
  if (f.category) query = query.eq("category_slug", f.category);
  if (f.level) query = query.eq("level", f.level);
  if (f.length) {
    const { min, max } = LENGTH_BUCKETS[f.length];
    query = query.gte("duration_sec", min).lt("duration_sec", max);
  }
  query =
    f.sort === "popular"
      ? query.order("enrollment_count", { ascending: false }).order("published_at", { ascending: false })
      : f.sort === "rating"
        ? query.order("rating_avg", { ascending: false, nullsFirst: false }).order("rating_count", { ascending: false })
        : query.order("published_at", { ascending: false });
  const from = (f.page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);

  // PGRST103: the page is past the last result (a stale or hand-edited URL).
  if (error?.code === "PGRST103") return { courses: [], total: 0, pageCount: 0, outOfRange: true };
  if (error) throw new Error(`Could not search courses: ${error.message}`);
  const total = count ?? 0;
  return { courses: data, total, pageCount: Math.ceil(total / PAGE_SIZE), outOfRange: false };
}

/** The course, its syllabus and instructor, in one request. RLS decides what the viewer may see. Deduplicated per request. */
export const getCourseDetail = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select(
      `id, slug, title, subtitle, summary, outcomes, level, status, cover_path, cover_seed, instructor_id, enrollment_count, rating_avg, rating_count,
       categories(name, slug),
       instructor:profiles!courses_instructor_id_fkey(full_name, bio, avatar_path),
       modules(id, title, position, lessons(id, title, kind, duration_sec, is_preview, position))`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load course: ${error.message}`);
  if (!data) return null;
  const modules = [...data.modules]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ ...m, lessons: [...m.lessons].sort((a, b) => a.position - b.position) }));
  const lessons = modules.flatMap((m) => m.lessons);
  return {
    ...data,
    modules,
    lessonCount: lessons.length,
    durationSec: lessons.reduce((sum, l) => sum + l.duration_sec, 0),
  };
});

export type CourseDetail = NonNullable<Awaited<ReturnType<typeof getCourseDetail>>>;

/** Whether the signed-in user is enrolled, and how many lessons they have completed. */
export async function getEnrollmentProgress(courseId: string, userId: string) {
  const supabase = await createClient();
  const [enrollment, completed] = await Promise.all([
    supabase.from("enrollments").select("id").eq("course_id", courseId).eq("user_id", userId).maybeSingle(),
    supabase
      .from("lesson_progress")
      .select("lesson_id", { count: "exact", head: true })
      .eq("course_id", courseId)
      .eq("user_id", userId)
      .eq("status", "completed"),
  ]);
  if (enrollment.error) throw new Error(`Could not load enrollment: ${enrollment.error.message}`);
  return { enrolled: Boolean(enrollment.data), completedLessons: completed.count ?? 0 };
}

export async function verifyCertificate(code: string) {
  const parsed = certificateCode.safeParse(code);
  if (!parsed.success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_certificate", { p_code: parsed.data });
  if (error) throw new Error(`Could not verify certificate: ${error.message}`);
  return data[0] ?? null;
}
