"use client";

import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { Button, Dialog, DialogContent, DialogTrigger, Skeleton } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { getPreviewLesson, type PreviewLesson } from "../actions";

type State = { status: "idle" | "loading" } | { status: "error"; message: string } | { status: "ready"; lesson: PreviewLesson | null };

/** "Preview" button on a free lesson; opens a dialog that plays it for anyone, signed in or not. */
export function PreviewLessonButton({ lessonId, title }: { lessonId: string; title: string }) {
  const [state, setState] = useState<State>({ status: "idle" });

  async function load() {
    setState({ status: "loading" });
    try {
      const res = await getPreviewLesson(lessonId);
      setState(res.ok ? { status: "ready", lesson: res.data } : { status: "error", message: res.error.message });
    } catch {
      setState({ status: "error", message: "We couldn't load this preview. Check your connection and try again." });
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        // Fetch on first open only; closing unmounts the content, which stops playback.
        if (open && state.status !== "ready") void load();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Play strokeWidth={1.5} aria-hidden="true" className="size-4" />
          Preview
          <span className="sr-only">: {title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent title={title} description="Free preview lesson" className="max-w-3xl">
        <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
          {(state.status === "idle" || state.status === "loading") && (
            <div aria-busy="true">
              <span className="sr-only">Loading preview</span>
              <Skeleton className="aspect-video w-full" />
            </div>
          )}
          {state.status === "error" && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-danger">{state.message}</p>
              <Button variant="secondary" size="sm" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          )}
          {state.status === "ready" && <PreviewBody title={title} lesson={state.lesson} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PreviewBody({ title, lesson }: { title: string; lesson: PreviewLesson | null }) {
  if (!lesson || (!lesson.video && !lesson.bodyMd)) {
    return <p className="text-sm text-muted">This lesson isn&rsquo;t available as a preview right now. Enroll to see the full course.</p>;
  }
  return (
    <>
      {lesson.video?.mode === "file" && (
        <video controls preload="metadata" title={title} src={lesson.video.url} className="aspect-video w-full rounded-card bg-surface-2" />
      )}
      {lesson.video?.mode === "embed" && (
        <iframe
          title={title}
          src={lesson.video.url}
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="aspect-video w-full rounded-card border border-border"
        />
      )}
      {lesson.video?.mode === "link" && (
        <Button asChild variant="secondary" className="self-start">
          <a href={lesson.video.url} target="_blank" rel="noopener noreferrer">
            Watch the video
            <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </a>
        </Button>
      )}
      {lesson.kind === "video" && !lesson.video && (
        <p className="text-sm text-muted">The video for this lesson couldn&rsquo;t be loaded. Try again in a moment.</p>
      )}
      {lesson.bodyMd && <Markdown>{lesson.bodyMd}</Markdown>}
    </>
  );
}
