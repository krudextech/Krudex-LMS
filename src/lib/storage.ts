import { env } from "@/lib/env";

export type PublicBucket = "avatars" | "covers";
export type PrivateBucket = "course-media" | "submissions";

/** Public URL for a file in a public bucket (avatars, covers). Private files need a signed URL from getMediaUrl. */
export function publicUrl(bucket: PublicBucket, path: string): string {
  return `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Upload limits and types; mirrored by the bucket settings in supabase/migrations/…_storage.sql. */
export const UPLOAD_RULES = {
  video: { bucket: "course-media", maxBytes: 500 * 1024 * 1024, mime: ["video/mp4", "video/webm"] },
  resource: {
    bucket: "course-media",
    maxBytes: 25 * 1024 * 1024,
    mime: ["application/pdf", "application/zip", "application/x-zip-compressed", "image/png", "image/jpeg", "image/webp"],
  },
  cover: { bucket: "covers", maxBytes: 5 * 1024 * 1024, mime: ["image/png", "image/jpeg", "image/webp"] },
  avatar: { bucket: "avatars", maxBytes: 5 * 1024 * 1024, mime: ["image/png", "image/jpeg", "image/webp"] },
  submission: {
    bucket: "submissions",
    maxBytes: 25 * 1024 * 1024,
    mime: ["application/pdf", "application/zip", "application/x-zip-compressed", "image/png", "image/jpeg", "image/webp"],
  },
} as const;

export type UploadKind = keyof typeof UPLOAD_RULES;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  const mb = bytes / (1024 * 1024);
  // Pick decimals from the rounded value so 10485759 bytes reads "10 MB", not "10.0 MB".
  return Math.round(mb * 10) / 10 < 10 ? `${mb.toFixed(1)} MB` : `${Math.round(mb)} MB`;
}
