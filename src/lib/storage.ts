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
  // Round first so 10485759 bytes reads "10 MB", and 5 MB reads "5 MB" rather than "5.0 MB".
  const tenths = Math.round(mb * 10) / 10;
  return `${tenths < 10 ? tenths : Math.round(mb)} MB`;
}

const MIME_LABEL: Record<string, string> = {
  "application/pdf": "PDF",
  "application/zip": "ZIP",
  "application/x-zip-compressed": "ZIP",
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WebP",
  "video/mp4": "MP4",
  "video/webm": "WebM",
};

/** "PDF, ZIP, PNG": human file-type names for a list of MIME types, duplicates (the two zip types) merged. */
export function mimeLabels(mime: readonly string[]): string {
  return [...new Set(mime.map((m) => MIME_LABEL[m] ?? m))].join(", ");
}
