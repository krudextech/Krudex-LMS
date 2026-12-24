"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ExternalLink } from "lucide-react";
import { Button, EmptyState, useToast } from "@/components/ui";
import { getMediaUrl } from "@/features/media/actions";
import { saveProgress } from "../actions";
import { CompleteBar } from "./complete-bar";
import type { VideoSource } from "./video-source";

const SAVE_EVERY_MS = 10_000;
const AUTO_COMPLETE_AT = 0.9;

type VideoLessonProps = {
  lessonId: string;
  title: string;
  source: VideoSource;
  positionSec: number;
  canTrack: boolean;
  done: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  onComplete: () => Promise<boolean>;
  nextHref: string | null;
  nextTitle: string | null;
  summary: ReactNode;
};

export function VideoLesson({ source, title, done, onComplete, nextHref, nextTitle, canTrack, summary, ...rest }: VideoLessonProps) {
  let player: ReactNode;
  if (source.kind === "file" || source.kind === "direct") {
    player = <NativeVideo {...rest} title={title} source={source} canTrack={canTrack} done={done} onComplete={onComplete} />;
  } else if (source.kind === "embed") {
    player = (
      <iframe
        src={source.url}
        title={`${title} (${source.provider} video)`}
        loading="lazy"
        allow="accelerometer; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-card border border-border bg-surface-2"
      />
    );
  } else if (source.kind === "link") {
    player = (
      <div className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6">
        <p className="text-sm text-muted">This video can&apos;t be played inside the course player.</p>
        <Button asChild variant="secondary">
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            Open video in a new tab
            <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </a>
        </Button>
      </div>
    );
  } else {
    player = (
      <EmptyState titleAs="h2" title="The video isn't ready yet" description="The instructor hasn't added the video for this lesson. Check back later." />
    );
  }

  // Native video completes itself at 90%; embeds can't report progress, so they get the primary button.
  const native = source.kind === "file" || source.kind === "direct";
  return (
    <div className="flex flex-col gap-6">
      {player}
      {canTrack && source.kind !== "none" && <CompleteBar done={done} onComplete={onComplete} nextHref={nextHref} nextTitle={nextTitle} quiet={native} />}
      {summary}
    </div>
  );
}

type NativeVideoProps = Pick<VideoLessonProps, "lessonId" | "title" | "positionSec" | "canTrack" | "done" | "videoRef" | "onComplete"> & {
  source: Extract<VideoSource, { kind: "file" | "direct" }>;
};

function NativeVideo({ lessonId, title, source, positionSec, canTrack, done, videoRef, onComplete }: NativeVideoProps) {
  const { toast } = useToast();
  const [src, setSrc] = useState<string | null>(source.kind === "direct" ? source.url : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Mutable playback bookkeeping; none of it affects rendering.
  const track = useRef({
    ready: false,
    lastTime: positionSec,
    lastSavedPos: positionSec,
    lastSavedAt: 0,
    completeFired: done,
    saveFailureShown: false,
  });

  useEffect(() => {
    if (source.kind !== "file") return;
    let live = true;
    getMediaUrl({ lessonId }).then((res) => {
      if (!live) return;
      if (res.ok) {
        setSrc(res.data.url);
        setLoadError(null);
      } else {
        setLoadError(res.error.message);
      }
    });
    return () => {
      live = false;
    };
  }, [source.kind, lessonId, attempt]);

  const save = useCallback(() => {
    const t = track.current;
    if (!canTrack || !t.ready) return;
    const pos = Math.floor(t.lastTime);
    if (pos === t.lastSavedPos) return;
    t.lastSavedPos = pos;
    t.lastSavedAt = Date.now();
    void saveProgress({ lessonId, positionSec: pos }).then((res) => {
      if (res.ok || t.saveFailureShown) return;
      t.saveFailureShown = true;
      toast({ title: "Your place isn't being saved", description: res.error.message, variant: "danger" });
    });
  }, [canTrack, lessonId, toast]);

  // Save when the tab is hidden and when leaving the lesson.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") save();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      save();
    };
  }, [save]);

  function onTimeUpdate(video: HTMLVideoElement) {
    const t = track.current;
    t.lastTime = video.currentTime;
    if (Date.now() - t.lastSavedAt >= SAVE_EVERY_MS) save();
    if (canTrack && !t.completeFired && video.duration > 0 && video.currentTime / video.duration >= AUTO_COMPLETE_AT) {
      t.completeFired = true;
      void onComplete();
    }
  }

  function onLoadedMetadata(video: HTMLVideoElement) {
    const t = track.current;
    // Resume where the learner left off, unless that was the last few seconds.
    if (positionSec > 0 && positionSec < video.duration - 5) video.currentTime = positionSec;
    t.lastTime = video.currentTime;
    t.lastSavedAt = Date.now();
    t.ready = true;
  }

  if (loadError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-card border border-danger bg-danger-soft p-6">
        <p className="text-sm text-text">{loadError}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setLoadError(null);
            // A private file gets a fresh signed link; a direct URL just remounts the element.
            if (source.kind === "file") {
              setSrc(null);
              setAttempt((a) => a + 1);
            }
          }}
        >
          Try loading the video again
        </Button>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-card border border-border bg-surface-2">
      {src ? (
        <video
          ref={videoRef}
          src={src}
          controls
          playsInline
          preload="metadata"
          title={title}
          aria-label={`Lesson video: ${title}`}
          className="size-full"
          onLoadedMetadata={(e) => onLoadedMetadata(e.currentTarget)}
          onTimeUpdate={(e) => onTimeUpdate(e.currentTarget)}
          onPause={save}
          onEnded={(e) => {
            track.current.lastTime = e.currentTarget.currentTime;
            save();
            if (canTrack && !track.current.completeFired) {
              track.current.completeFired = true;
              void onComplete();
            }
          }}
          onError={() => setLoadError("The video couldn't be loaded. Check your connection and try again.")}
        />
      ) : (
        <div role="status" className="flex size-full animate-pulse items-center justify-center text-sm text-muted motion-reduce:animate-none">
          Loading video
        </div>
      )}
    </div>
  );
}
