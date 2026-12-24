"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Badge, Sheet, SheetContent, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration, lessonsLabel } from "@/lib/format";
import { BookmarkButton } from "@/features/my-learning/components/toggle-buttons";
import { markComplete, saveProgress } from "../actions";
import type { PlayerData } from "../queries";
import { CompletionDialog } from "./completion-dialog";
import { Curriculum } from "./curriculum";
import { EnrollButton } from "./enroll-button";
import { useMediaQuery } from "@/lib/use-media-query";
import { usePref } from "./hooks";
import { LESSON_KIND } from "./lesson-kind";
import { LessonBody } from "./lesson-body";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { SidePanel, type SideTab } from "./side-panel";
import { TopBar } from "./top-bar";
import { useNotes } from "./use-notes";
import { videoSource } from "./video-source";

type CoursePlayerProps = {
  data: PlayerData;
  /** Server-rendered Markdown of the lesson body (video summary, article, assignment brief), or null. */
  body: ReactNode;
  suspended: boolean;
  learnerName: string;
};

// Stable column templates so toggling a pane animates the grid instead of shifting the content.
const COLUMNS = {
  both: "lg:grid-cols-[18rem_minmax(0,1fr)_20rem]",
  rail: "lg:grid-cols-[18rem_minmax(0,1fr)_0rem]",
  panel: "lg:grid-cols-[0rem_minmax(0,1fr)_20rem]",
  none: "lg:grid-cols-[0rem_minmax(0,1fr)_0rem]",
} as const;

export function CoursePlayer({ data, body, suspended, learnerName }: CoursePlayerProps) {
  const { course, lesson, order, modules, access } = data;
  const router = useRouter();
  const { toast } = useToast();
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Notifications about replies link to ?panel=questions.
  const openQuestions = useSearchParams().get("panel") === "questions";

  const [focusMode, setFocusMode] = usePref("krudex-player-focus", false);
  // The editor needs the width, so coding lessons start with both panes closed and remember their own choice.
  const [railOpen, setRailOpen] = usePref(lesson.kind === "code" ? "krudex-player-rail-code" : "krudex-player-rail", lesson.kind !== "code");
  const [notesOpen, setNotesOpen] = usePref(lesson.kind === "code" ? "krudex-player-notes-code" : "krudex-player-notes", lesson.kind !== "code");
  const [curriculumSheet, setCurriculumSheet] = useState(false);
  const [notesSheet, setNotesSheet] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [tab, setTab] = useState<SideTab>(openQuestions ? "questions" : "notes");
  const [focusSignal, setFocusSignal] = useState(0);
  const [extraDone, setExtraDone] = useState<ReadonlySet<string>>(() => new Set());

  const videoRef = useRef<HTMLVideoElement>(null);
  const noteFocusPending = useRef(false);
  const courseWasDone = useRef(data.courseCompleted);
  const resumePosition = useRef(data.positionSec);

  const canTrack = access === "full" && data.enrolled;
  const source = lesson.kind === "video" && data.content ? videoSource(data.content) : null;
  const seekable = source?.kind === "file" || source?.kind === "direct";
  const canDiscuss = access === "full";
  const hasPane = canTrack || canDiscuss || data.resources.length > 0;

  const doneIds = useMemo(() => new Set([...order.filter((l) => l.completed).map((l) => l.id), ...extraDone]), [order, extraDone]);
  const done = doneIds.has(lesson.id);
  const progress = { done: doneIds.size, total: order.length };

  const index = order.findIndex((l) => l.id === lesson.id);
  const prevHref = index > 0 ? `/learn/${course.slug}/${order[index - 1].id}` : null;
  const nextHref = index < order.length - 1 ? `/learn/${course.slug}/${order[index + 1].id}` : null;

  const getNotePosition = useCallback(() => (seekable && videoRef.current ? Math.floor(videoRef.current.currentTime) : null), [seekable]);
  const notes = useNotes(lesson.id, data.notes, getNotePosition);

  // Records this as the last lesson visited, keeping any saved video position.
  useEffect(() => {
    if (canTrack) void saveProgress({ lessonId: lesson.id, positionSec: resumePosition.current });
  }, [canTrack, lesson.id]);

  const afterChange = useCallback(
    (courseCompleted: boolean) => {
      router.refresh();
      if (courseCompleted && !courseWasDone.current) {
        courseWasDone.current = true;
        setCelebrate(true);
      }
    },
    [router],
  );

  const completeLesson = useCallback(async () => {
    const id = lesson.id;
    setExtraDone((s) => new Set(s).add(id));
    const res = await markComplete(id);
    if (!res.ok) {
      setExtraDone((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
      toast({ title: "Couldn't mark this lesson complete", description: res.error.message, variant: "danger" });
      return false;
    }
    afterChange(res.data.courseCompleted);
    return true;
  }, [lesson.id, afterChange, toast]);

  const onResult = useCallback(
    ({ completed, courseCompleted }: { completed: boolean; courseCompleted: boolean }) => {
      if (completed) setExtraDone((s) => new Set(s).add(lesson.id));
      afterChange(courseCompleted);
    },
    [lesson.id, afterChange],
  );

  useEffect(() => {
    if (!openQuestions) return;
    setFocusMode(false);
    if (window.matchMedia("(min-width: 1024px)").matches) setNotesOpen(true);
    else setNotesSheet(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [openQuestions, setFocusMode, setNotesOpen]);

  const consumeNoteFocus = useCallback(() => {
    const pending = noteFocusPending.current;
    noteFocusPending.current = false;
    return pending;
  }, []);

  const openNotes = useCallback(() => {
    if (!canTrack) return;
    noteFocusPending.current = true;
    setFocusMode(false);
    setTab("notes");
    if (isDesktop) setNotesOpen(true);
    else setNotesSheet(true);
    setFocusSignal((n) => n + 1);
  }, [canTrack, isDesktop, setFocusMode, setNotesOpen]);

  const seekTo = useCallback((sec: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = sec;
    setNotesSheet(false);
    // Autoplay can be refused by the browser; the learner can press play themselves.
    video.play().catch(() => {});
  }, []);

  const toggleRail = () => {
    if (!isDesktop) return setCurriculumSheet(true);
    if (focusMode) {
      setFocusMode(false);
      setRailOpen(true);
    } else {
      setRailOpen(!railOpen);
    }
  };

  const toggleNotes = () => {
    if (!isDesktop) return setNotesSheet(true);
    if (focusMode) {
      setFocusMode(false);
      setNotesOpen(true);
    } else {
      setNotesOpen(!notesOpen);
    }
  };

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [data-no-shortcuts]')) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;

      switch (e.key) {
        case "j":
        case "J":
          if (prevHref) router.push(prevHref);
          break;
        case "k":
        case "K":
          if (nextHref) router.push(nextHref);
          break;
        case "n":
        case "N":
          if (!canTrack) return;
          e.preventDefault();
          openNotes();
          break;
        case "f":
        case "F":
          setFocusMode(!focusMode);
          break;
        case "?":
          setShortcutsOpen(true);
          break;
        case " ": {
          const video = videoRef.current;
          if (!video || (target !== document.body && target?.id !== "main" && target !== document.documentElement)) return;
          e.preventDefault();
          if (video.paused) video.play().catch(() => {});
          else video.pause();
          break;
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prevHref, nextHref, canTrack, focusMode, openNotes, router, setFocusMode]);

  const railVisible = railOpen && !focusMode;
  const paneVisible = hasPane && notesOpen && !focusMode;
  const columns = COLUMNS[railVisible ? (paneVisible ? "both" : "rail") : paneVisible ? "panel" : "none"];
  const { Icon: KindIcon, label: kindLabel } = LESSON_KIND[lesson.kind];

  const paneLabel = canTrack ? "Notes and questions" : canDiscuss ? "Questions and resources" : "Resources";

  const curriculum = (onNavigate?: () => void) => (
    <Curriculum slug={course.slug} modules={modules} currentId={lesson.id} doneIds={doneIds} allUnlocked={access === "full"} onNavigate={onNavigate} />
  );
  const sidePanel = (
    <SidePanel
      tab={tab}
      onTab={setTab}
      lessonId={lesson.id}
      canNote={canTrack}
      canDiscuss={canDiscuss}
      canPost={canDiscuss && !suspended}
      notes={notes}
      seekable={seekable}
      onSeek={seekTo}
      resources={data.resources}
      consumeNoteFocus={consumeNoteFocus}
      focusSignal={focusSignal}
    />
  );

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-bg">
      <TopBar
        courseHref={data.enrolled ? `/my-learning/${course.slug}` : `/courses/${course.slug}`}
        courseTitle={course.title}
        progress={progress}
        prevHref={prevHref}
        nextHref={nextHref}
        railVisible={railVisible}
        onCurriculum={toggleRail}
        showNotes={hasPane}
        notesActive={isDesktop ? paneVisible : notesSheet}
        notesLabel={paneLabel}
        onNotes={toggleNotes}
        focusMode={focusMode}
        onFocus={() => setFocusMode(!focusMode)}
        onShortcuts={() => setShortcutsOpen(true)}
      />

      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-[var(--duration-base)] lg:ease-out",
          columns,
        )}
      >
        <aside aria-label="Curriculum" inert={!railVisible} className="row-start-1 min-w-0 overflow-hidden max-lg:hidden lg:col-start-1">
          <div className="relative h-full w-72 overflow-y-auto border-r border-border bg-surface p-4">{curriculum()}</div>
        </aside>

        <main id="main" tabIndex={0} className="relative col-start-1 row-start-1 min-w-0 overflow-y-auto focus-visible:-outline-offset-2 lg:col-start-2">
          <div className={cn("mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-8", lesson.kind === "code" ? "sm:py-6" : "max-w-6xl sm:py-10")}>
            {access === "preview" && !data.enrolled && (
              <div role="note" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent bg-accent-soft px-4 py-3 text-sm text-text">
                <p>Free preview — enroll to track progress.</p>
                {!suspended && <EnrollButton courseId={course.id} variant="secondary" />}
              </div>
            )}
            {access === "full" && !data.enrolled && (
              <p role="note" className="rounded-card border border-border bg-surface px-4 py-3 text-sm text-muted">
                You&apos;re viewing this lesson as the course owner. Progress and notes aren&apos;t saved.
              </p>
            )}

            <header className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <h1 className="min-w-0 break-words text-2xl text-text sm:text-3xl">{lesson.title}</h1>
                {canTrack && <BookmarkButton lessonId={lesson.id} bookmarked={data.bookmarked} />}
              </div>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <KindIcon strokeWidth={1.5} aria-hidden="true" className="size-4" />
                <span>{kindLabel}</span>
                {lesson.durationSec > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatDuration(lesson.durationSec)}</span>
                  </>
                )}
                {done && <Badge variant="success">Completed</Badge>}
              </p>
            </header>

            <LessonBody
              data={data}
              body={body}
              suspended={suspended}
              canTrack={canTrack}
              done={done}
              videoRef={videoRef}
              nextHref={nextHref}
              nextTitle={nextHref ? order[index + 1].title : null}
              onComplete={completeLesson}
              onResult={onResult}
            />
          </div>
        </main>

        {hasPane && (
          <aside aria-label={paneLabel} inert={!paneVisible} className="row-start-1 min-w-0 overflow-hidden max-lg:hidden lg:col-start-3">
            <div className="relative flex h-full w-80 flex-col overflow-hidden border-l border-border bg-surface p-4">{isDesktop && sidePanel}</div>
          </aside>
        )}
      </div>

      <Sheet open={curriculumSheet && !isDesktop} onOpenChange={setCurriculumSheet}>
        <SheetContent side="left" title="Curriculum" description={`${lessonsLabel(progress.done, progress.total)} complete`}>
          {curriculum(() => setCurriculumSheet(false))}
        </SheetContent>
      </Sheet>
      {hasPane && (
        <Sheet open={notesSheet && !isDesktop} onOpenChange={setNotesSheet}>
          <SheetContent side="right" title={paneLabel}>
            <div className="flex min-h-0 flex-1 flex-col">{sidePanel}</div>
          </SheetContent>
        </Sheet>
      )}

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <CompletionDialog open={celebrate} onOpenChange={setCelebrate} courseTitle={course.title} learnerName={learnerName} coverSeed={course.coverSeed} />
    </div>
  );
}
