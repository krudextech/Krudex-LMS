"use client";

import type { ReactNode, RefObject } from "react";
import type { PlayerData } from "../queries";
import { CodeLesson } from "@/features/code/components/code-lesson";
import { AssignmentLesson } from "./assignment-lesson";
import { DueNote } from "@/features/planner/components/due-note";
import { CompleteBar } from "./complete-bar";
import { LockedPanel } from "./locked-panel";
import { QuizLesson } from "./quiz-lesson";
import { VideoLesson } from "./video-lesson";
import { videoSource } from "./video-source";

type LessonBodyProps = {
  data: PlayerData;
  /** Server-rendered Markdown of the lesson body, or null. */
  body: ReactNode;
  suspended: boolean;
  canTrack: boolean;
  done: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  nextHref: string | null;
  nextTitle: string | null;
  onComplete: () => Promise<boolean>;
  onResult: (result: { completed: boolean; courseCompleted: boolean }) => void;
};

export function LessonBody({ data, body, suspended, canTrack, done, videoRef, nextHref, nextTitle, onComplete, onResult }: LessonBodyProps) {
  const { lesson, course, content } = data;
  if (data.access === "locked" || !content) {
    return <LockedPanel courseId={course.id} courseTitle={course.title} enrolled={data.enrolled} suspended={suspended} />;
  }

  switch (lesson.kind) {
    case "video":
      return (
        <VideoLesson
          lessonId={lesson.id}
          title={lesson.title}
          source={videoSource(content)}
          positionSec={data.positionSec}
          canTrack={canTrack}
          done={done}
          videoRef={videoRef}
          onComplete={onComplete}
          nextHref={nextHref}
          nextTitle={nextTitle}
          summary={body}
        />
      );
    case "article":
      return (
        <div className="flex flex-col gap-8">
          {body ?? <p className="text-sm text-muted">This article has no text yet.</p>}
          {canTrack && <CompleteBar done={done} onComplete={onComplete} nextHref={nextHref} nextTitle={nextTitle} />}
        </div>
      );
    case "quiz":
      return (
        <div className="flex flex-col gap-8">
          {body}
          {data.quiz && (
            <QuizLesson
              lessonId={lesson.id}
              quiz={data.quiz}
              passScore={lesson.passScore}
              maxAttempts={lesson.maxAttempts}
              canTrack={canTrack}
              continueHref={nextHref ?? `/courses/${course.slug}`}
              continueLabel={nextHref ? "Continue" : "Back to course"}
              onResult={onResult}
            />
          )}
        </div>
      );
    case "code":
      return data.code ? (
        <CodeLesson lessonId={lesson.id} data={data.code} statement={body} canTrack={canTrack} done={done} nextHref={nextHref} onResult={onResult} />
      ) : (
        <p className="text-sm text-muted">This exercise isn&apos;t ready yet. Check back later.</p>
      );
    case "assignment":
      return (
        <div className="flex flex-col gap-8">
          {body}
          {data.dueDay && <DueNote dueDay={data.dueDay} submittedAt={data.submission?.submittedAt ?? null} />}
          <AssignmentLesson courseId={course.id} lessonId={lesson.id} submission={data.submission} canTrack={canTrack} onResult={onResult} />
        </div>
      );
  }
}
