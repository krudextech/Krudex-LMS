"use client";

import { attachMedia, createUploadUrl } from "./actions";
import type { UploadKind } from "@/lib/storage";

export type UploadHandle = { promise: Promise<{ path: string }>; cancel: () => void };

/**
 * Uploads a file straight to Supabase Storage with progress and cancel (supabase-js has no progress events,
 * so the signed URL is PUT with XMLHttpRequest). Resolves with the storage path; call attachMedia afterwards
 * (or pass the path to submitAssignment for submissions).
 */
export function uploadFile(
  file: File,
  target: { kind: UploadKind; courseId?: string; lessonId?: string },
  onProgress: (fraction: number) => void,
): UploadHandle {
  const xhr = new XMLHttpRequest();
  let cancelled = false;

  const promise = (async () => {
    const res = await createUploadUrl({ ...target, fileName: file.name, size: file.size, mime: file.type });
    if (!res.ok) throw new Error(res.error.message);
    if (cancelled) throw new DOMException("Upload cancelled", "AbortError");

    await new Promise<void>((resolve, reject) => {
      xhr.open("PUT", res.data.signedUrl);
      xhr.setRequestHeader("content-type", file.type);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("The upload failed. Check your connection and try again."));
      xhr.onerror = () => reject(new Error("The upload failed. Check your connection and try again."));
      xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
      xhr.send(file);
    });
    onProgress(1);
    return { path: res.data.path };
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
      xhr.abort();
    },
  };
}

export { attachMedia };
