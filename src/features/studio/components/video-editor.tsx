"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input } from "@/components/ui";
import { attachMedia } from "@/features/media/upload";
import { getMediaUrl } from "@/features/media/actions";
import { videoFileSeconds } from "@/features/media/video-length";
import { saveLessonContent } from "../actions";
import { FileUploader } from "./file-uploader";
import { SaveMessage } from "./save-message";
import { useSave, useUnsavedWarning } from "./use-save";
import { parseVideoUrl, VIDEO_LINK_HINT } from "./video";

type Props = { courseId: string; lessonId: string; videoUrl: string | null; videoPath: string | null };

function Player({ lessonId, videoUrl, videoPath }: Omit<Props, "courseId">) {
  // The signed URL is for one specific file, so the state remembers which path it belongs to.
  const [signed, setSigned] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!videoPath) return;
    let live = true;
    void getMediaUrl({ lessonId }).then((res) => live && setSigned({ path: videoPath, url: res.ok ? res.data.url : null }));
    return () => {
      live = false;
    };
  }, [lessonId, videoPath]);

  if (videoPath) {
    if (signed?.path !== videoPath) return <p className="text-sm text-muted">Loading preview…</p>;
    if (!signed.url) return <p className="text-sm text-danger">We couldn&apos;t load a preview of the uploaded file. Reload the page to try again.</p>;
    return <video controls preload="metadata" src={signed.url} className="aspect-video w-full max-w-xl rounded-card bg-surface-2" />;
  }
  const source = videoUrl ? parseVideoUrl(videoUrl) : null;
  if (!source) return <p className="text-sm text-muted">This link can&apos;t be previewed here. Check that it opens in a browser.</p>;
  return source.kind === "embed" ? (
    <iframe
      src={source.src}
      title="Video preview"
      allow="fullscreen; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
      className="aspect-video w-full max-w-xl rounded-card border border-border"
    />
  ) : (
    <video controls preload="metadata" src={source.src} className="aspect-video w-full max-w-xl rounded-card bg-surface-2" />
  );
}

export function VideoEditor({ courseId, lessonId, videoUrl, videoPath }: Props) {
  const router = useRouter();
  const [link, setLink] = useState(videoUrl ?? "");
  const { pending, status, run } = useSave();
  const [error, setError] = useState<string>();
  const dirty = link.trim() !== (videoUrl ?? "");
  useUnsavedWarning(dirty);

  async function saveLink() {
    const value = link.trim();
    if (value && !parseVideoUrl(value)) return setError(VIDEO_LINK_HINT);
    setError(undefined);
    const res = await run(() => saveLessonContent({ lessonId, videoUrl: value }), {
      inline: true,
      success: value ? "Video link saved." : "Video link removed.",
    });
    if (!res.ok) setError(res.error.fieldErrors?.videoUrl?.[0]);
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <p className="text-sm text-text" aria-live="polite">
        Current source:{" "}
        <span className="font-medium">
          {videoPath ? "uploaded file" : videoUrl ? "link" : "none yet"}
        </span>
        {!videoPath && videoUrl && <span className="break-all text-muted"> ({videoUrl})</span>}
      </p>
      {(videoPath || videoUrl) && <Player lessonId={lessonId} videoUrl={videoUrl} videoPath={videoPath} />}

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Upload a video</h3>
        <FileUploader
          kind="video"
          courseId={courseId}
          lessonId={lessonId}
          buttonLabel="Upload video"
          attach={async ({ path, file }) =>
            attachMedia({ kind: "video", courseId, lessonId, path, durationSec: (await videoFileSeconds(file)) ?? undefined })
          }
          onDone={() => router.refresh()}
        />
        <p className="text-sm text-muted">Uploading replaces a pasted link.</p>
      </div>

      <form
        noValidate
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void saveLink();
        }}
      >
        <h3 className="text-base font-semibold">Or paste a link</h3>
        <Field label="Video link" error={error} hint={`${VIDEO_LINK_HINT} Leave it empty to remove the link. Saving a link replaces an uploaded file.`}>
          <Input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="secondary" loading={pending}>
            Save link
          </Button>
          <SaveMessage status={status} dirty={dirty && !pending} />
        </div>
      </form>
    </div>
  );
}
