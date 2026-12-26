"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth";
import { formatBytes, mimeLabels, UPLOAD_RULES, type UploadKind } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { removeFiles } from "./cleanup";

const uploadRequest = z.object({
  kind: z.enum(Object.keys(UPLOAD_RULES) as [UploadKind, ...UploadKind[]]),
  courseId: z.uuid().optional(),
  lessonId: z.uuid().optional(),
  fileName: z.string().trim().min(1).max(200),
  size: z.number().int().positive(),
  mime: z.string(),
});

const safeFileName = (name: string) =>
  name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(-80) || "file";

/**
 * Step 1 of an upload: validates type, size and ownership, then returns a signed URL the browser PUTs the file to.
 * Storage RLS re-checks ownership when the URL is created, so a forged courseId fails there too.
 */
export async function createUploadUrl(
  input: z.input<typeof uploadRequest>,
): Promise<ActionResult<{ bucket: string; path: string; signedUrl: string }>> {
  const parsed = parse(uploadRequest, input);
  if (!parsed.ok) return parsed.result;
  const { kind, courseId, lessonId, fileName, size, mime } = parsed.data;

  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so you can't upload files.");

  const rule = UPLOAD_RULES[kind];
  if (!(rule.mime as readonly string[]).includes(mime)) {
    return fail("VALIDATION", `That file type isn't supported here. Use ${mimeLabels(rule.mime)}.`);
  }
  if (size > rule.maxBytes) return fail("VALIDATION", `That file is ${formatBytes(size)}. The limit is ${formatBytes(rule.maxBytes)}.`);

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const name = safeFileName(fileName);
  let path: string;

  if (kind === "avatar") {
    path = `${user.id}/${id}-${name}`;
  } else {
    if (!courseId) return fail("VALIDATION", "Missing course.");
    if (kind === "video" || kind === "resource" || kind === "submission") {
      if (!lessonId) return fail("VALIDATION", "Missing lesson.");
      const { data: lesson } = await supabase.from("lessons").select("id").eq("id", lessonId).eq("course_id", courseId).maybeSingle();
      if (!lesson) return fail("NOT_FOUND", "That lesson no longer exists. Reload the page.");
    }
    if (kind === "submission") {
      path = `${courseId}/${user.id}/${lessonId}-${id}-${name}`;
    } else {
      const { data: course } = await supabase.from("courses").select("instructor_id").eq("id", courseId).maybeSingle();
      if (!course || (course.instructor_id !== user.id && user.role !== "admin")) {
        return fail("FORBIDDEN", "You can only upload files to your own courses.");
      }
      path = kind === "cover" ? `${courseId}/${id}-${name}` : `${courseId}/${lessonId}/${id}-${name}`;
    }
  }

  const { data, error } = await supabase.storage.from(rule.bucket).createSignedUploadUrl(path);
  if (error || !data) return fail("FORBIDDEN", "You don't have permission to upload this file.");
  return ok({ bucket: rule.bucket, path: data.path, signedUrl: data.signedUrl });
}

const attachRequest = z.discriminatedUnion("kind", [
  // durationSec: the file's own length, read in the browser, so the lesson shows the real running time.
  z.object({ kind: z.literal("video"), courseId: z.uuid(), lessonId: z.uuid(), path: z.string(), durationSec: z.number().int().min(1).max(86_400).optional() }),
  z.object({ kind: z.literal("resource"), courseId: z.uuid(), lessonId: z.uuid(), path: z.string(), name: z.string().trim().min(1).max(200), size: z.number().int().nonnegative() }),
  z.object({ kind: z.literal("cover"), courseId: z.uuid(), path: z.string() }),
  z.object({ kind: z.literal("avatar"), path: z.string() }),
]);

/** Step 2 of an upload: records the uploaded file's path on the right row. The path must sit under the expected prefix. */
export async function attachMedia(input: z.input<typeof attachRequest>): Promise<ActionResult<null>> {
  const parsed = parse(attachRequest, input);
  if (!parsed.ok) return parsed.result;
  const req = parsed.data;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  const supabase = await createClient();

  const expectedPrefix =
    req.kind === "avatar" ? `${user.id}/` : req.kind === "cover" ? `${req.courseId}/` : `${req.courseId}/${req.lessonId}/`;
  if (!req.path.startsWith(expectedPrefix) || req.path.includes("..")) return fail("VALIDATION", "That upload doesn't belong here.");

  let error;
  let replaced: string | null | undefined;
  if (req.kind === "video") {
    replaced = (await supabase.from("lesson_content").select("video_path").eq("lesson_id", req.lessonId).maybeSingle()).data?.video_path;
    ({ error } = await supabase.from("lesson_content").upsert({ lesson_id: req.lessonId, video_path: req.path, video_url: null }));
    if (!error && req.durationSec) {
      ({ error } = await supabase.from("lessons").update({ duration_sec: req.durationSec }).eq("id", req.lessonId).select("id").single());
    }
  } else if (req.kind === "resource") {
    ({ error } = await supabase.from("lesson_resources").insert({ lesson_id: req.lessonId, name: req.name, file_path: req.path, size_bytes: req.size }));
  } else if (req.kind === "cover") {
    replaced = (await supabase.from("courses").select("cover_path").eq("id", req.courseId).maybeSingle()).data?.cover_path;
    ({ error } = await supabase.from("courses").update({ cover_path: req.path }).eq("id", req.courseId).select("id").single());
  } else {
    replaced = (await supabase.from("profiles").select("avatar_path").eq("id", user.id).maybeSingle()).data?.avatar_path;
    ({ error } = await supabase.from("profiles").update({ avatar_path: req.path }).eq("id", user.id));
  }
  if (error) return fromDbError(error);
  if (replaced !== req.path) await removeFiles(supabase, UPLOAD_RULES[req.kind].bucket, [replaced]);
  revalidatePath("/", "layout");
  return ok(null);
}

/** Short-lived (1 hour) link to a private lesson video or resource. RLS decides whether the caller may see it. */
export async function getMediaUrl(
  input: { lessonId: string } | { resourceId: string } | { submissionLessonId: string },
): Promise<ActionResult<{ url: string }>> {
  const supabase = await createClient();
  let path: string | null | undefined;
  if ("submissionLessonId" in input) {
    // The learner's own uploaded file for an assignment (submissions bucket; storage RLS allows the uploader).
    const user = await getCurrentUser();
    if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
    const { data } = await supabase.from("submissions").select("file_path").eq("lesson_id", input.submissionLessonId).eq("user_id", user.id).maybeSingle();
    if (!data?.file_path) return fail("NOT_FOUND", "This submission has no attached file.");
    const { data: signed, error } = await supabase.storage.from("submissions").createSignedUrl(data.file_path, 3600);
    if (error || !signed) return fail("FORBIDDEN", "You don't have access to this file.");
    return ok({ url: signed.signedUrl });
  }
  if ("resourceId" in input) {
    const { data } = await supabase.from("lesson_resources").select("file_path").eq("id", input.resourceId).maybeSingle();
    path = data?.file_path;
  } else {
    const { data } = await supabase.from("lesson_content").select("video_path").eq("lesson_id", input.lessonId).maybeSingle();
    path = data?.video_path;
  }
  if (!path) return fail("NOT_FOUND", "This file isn't available. Enroll in the course or reload the page.");
  const { data, error } = await supabase.storage.from("course-media").createSignedUrl(path, 3600);
  if (error || !data) return fail("FORBIDDEN", "You don't have access to this file.");
  return ok({ url: data.signedUrl });
}
