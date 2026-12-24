"use server";

import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action";
import { getMediaUrl } from "@/features/media/actions";
import { createClient } from "@/lib/supabase/server";
import { getFeaturedCategories, getPopularCourses, searchCourses, type CourseCardData } from "./queries";
import { catalogFilters } from "./schemas";

export type VideoSource = { mode: "file" | "embed" | "link"; url: string };

export type PreviewLesson = {
  id: string;
  title: string;
  kind: "video" | "article" | "quiz" | "assignment" | "code";
  video: VideoSource | null;
  bodyMd: string | null;
};

export type QuickSearch = {
  topics: { slug: string; name: string; glyph: string }[];
  courses: { slug: string; title: string; topic: string | null; level: NonNullable<CourseCardData["level"]>; durationSec: number | null }[];
  total: number;
};

const QUICK_RESULTS = 5;

/** What the header search shows: the best matches, or topics and popular courses before anything is typed. */
export async function quickSearch(text: string): Promise<ActionResult<QuickSearch>> {
  const filters = catalogFilters.safeParse({ q: text, sort: "popular" });
  if (!filters.success) return fail("VALIDATION", "Type a course, topic or skill.");
  const brief = (courses: CourseCardData[]) =>
    courses.map((c) => ({ slug: c.slug!, title: c.title!, topic: c.category_name, level: c.level!, durationSec: c.duration_sec }));
  try {
    if (filters.data.q) {
      const { courses, total } = await searchCourses(filters.data);
      return ok({ topics: [], courses: brief(courses.slice(0, QUICK_RESULTS)), total });
    }
    const [topics, popular] = await Promise.all([getFeaturedCategories(), getPopularCourses()]);
    return ok({ topics: topics.map(({ slug, name, glyph }) => ({ slug, name, glyph })), courses: brief(popular), total: popular.length });
  } catch (error) {
    console.error("[quickSearch]", error);
    return fail("INTERNAL", "Search isn't responding. Try again in a moment.");
  }
}

// Ids are interpolated into a URL, so only accept what real ids look like.
function embed(base: string, id: string | null | undefined): VideoSource | null {
  return id && /^[\w-]{3,40}$/.test(id) ? { mode: "embed", url: base + id } : null;
}

/** Direct files play in <video>; YouTube and Vimeo page URLs become their embed URLs; anything else is a link. */
function toVideoSource(raw: string): VideoSource | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (/\.(mp4|webm)$/i.test(url.pathname)) return { mode: "file", url: url.toString() };

  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") return embed("https://www.youtube-nocookie.com/embed/", url.pathname.slice(1));
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = url.pathname.startsWith("/embed/") ? url.pathname.slice(7) : url.searchParams.get("v");
    return embed("https://www.youtube-nocookie.com/embed/", id);
  }
  if (host === "vimeo.com") return embed("https://player.vimeo.com/video/", url.pathname.split("/").filter(Boolean)[0]);
  return { mode: "link", url: url.toString() };
}

/** Content of a free-preview lesson, for anyone. Returns ok(null) when the lesson is not a preview or has no content. */
export async function getPreviewLesson(lessonId: string): Promise<ActionResult<PreviewLesson | null>> {
  if (!z.uuid().safeParse(lessonId).success) return fail("VALIDATION", "Unknown lesson.");
  const supabase = await createClient();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .select("id, title, kind")
    .eq("id", lessonId)
    .eq("is_preview", true)
    .maybeSingle();
  if (error) return fail("INTERNAL", "We couldn't load this preview. Try again in a moment.");
  if (!lesson) return ok(null);

  // lesson_content is protected by RLS: previews of published courses are readable by anyone.
  const { data: content } = await supabase
    .from("lesson_content")
    .select("body_md, video_url, video_path")
    .eq("lesson_id", lessonId)
    .maybeSingle();
  if (!content) return ok(null);

  let video: VideoSource | null = null;
  if (lesson.kind === "video") {
    if (content.video_path) {
      const media = await getMediaUrl({ lessonId });
      if (media.ok) video = { mode: "file", url: media.data.url };
    } else if (content.video_url) {
      video = toVideoSource(content.video_url);
    }
  }
  return ok({ id: lesson.id, title: lesson.title, kind: lesson.kind, video, bodyMd: content.body_md });
}
