import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { CodeExerciseForm } from "@/features/studio/components/code-exercise-form";
import { LessonDetailsForm } from "@/features/studio/components/lesson-details-form";
import { LESSON_KIND } from "@/features/studio/components/lesson-kind";
import { MarkdownEditor } from "@/features/studio/components/markdown-editor";
import { QuizBuilder } from "@/features/studio/components/quiz-builder";
import { ResourcesPanel } from "@/features/studio/components/resources-panel";
import { VideoEditor } from "@/features/studio/components/video-editor";
import { getLessonEditor } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Edit lesson" };

// Reads the session, so loading.tsx wraps it in Suspense. The layout has already checked the course is yours.
export default async function LessonEditorPage({ params }: PageProps<"/studio/courses/[id]/lessons/[lessonId]">) {
  const { id, lessonId } = await params;
  const data = await getLessonEditor(id, lessonId);
  if (!data) notFound();
  const { lesson, resources, questions, exercise, videoLessons, prev, next } = data;
  const base = `/studio/courses/${id}`;

  const section = "flex flex-col gap-4 border-t border-border pt-8";
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`${base}/curriculum`} className="inline-flex items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
          Back to curriculum
        </Link>
        <nav aria-label="Lesson navigation" className="flex flex-wrap gap-2">
          {prev ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`${base}/lessons/${prev.id}`}>
                <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
                Previous<span className="sr-only"> lesson: {prev.title}</span>
              </Link>
            </Button>
          ) : (
            <Button variant="secondary" size="sm" disabled>
              <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
              Previous
            </Button>
          )}
          {next ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`${base}/lessons/${next.id}`}>
                Next<span className="sr-only"> lesson: {next.title}</span>
                <ChevronRight strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button variant="secondary" size="sm" disabled>
              Next
              <ChevronRight strokeWidth={1.5} aria-hidden="true" className="size-4" />
            </Button>
          )}
        </nav>
      </div>

      <section aria-labelledby="details" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="details" className="min-w-0 break-words text-2xl">
            Edit lesson
          </h2>
          <Badge variant="accent">{LESSON_KIND[lesson.kind].label}</Badge>
        </div>
        <LessonDetailsForm key={lesson.id} courseId={id} lesson={lesson} />
      </section>

      <section aria-labelledby="content" className={section}>
        <h2 id="content" className="text-2xl">
          {lesson.kind === "quiz" ? "Quiz" : lesson.kind === "video" ? "Video" : lesson.kind === "assignment" ? "Assignment brief" : lesson.kind === "code" ? "Problem" : "Article"}
        </h2>
        {lesson.kind === "video" && <VideoEditor key={lesson.id} courseId={id} lessonId={lesson.id} videoUrl={lesson.videoUrl} videoPath={lesson.videoPath} />}
        {lesson.kind === "quiz" ? (
          <QuizBuilder key={lesson.id} lessonId={lesson.id} passScore={lesson.passScore} maxAttempts={lesson.maxAttempts} questions={questions} />
        ) : lesson.kind === "video" ? (
          <div className="flex flex-col gap-3 border-t border-border pt-6">
            <h3 className="text-base font-semibold">Summary</h3>
            <MarkdownEditor key={lesson.id} lessonId={lesson.id} initial={lesson.bodyMd} label="Video summary" hint="Notes shown under the video. Markdown is supported. Optional." />
          </div>
        ) : (
          <MarkdownEditor
            key={lesson.id}
            lessonId={lesson.id}
            initial={lesson.bodyMd}
            label={lesson.kind === "assignment" ? "Assignment brief" : lesson.kind === "code" ? "Problem statement" : "Article text"}
            hint={
              lesson.kind === "assignment"
                ? "Describe what learners should submit and how it will be graded. Markdown is supported. Required before you submit the course for review."
                : lesson.kind === "code"
                  ? "Explain what the function should do and the limits of its input. The first three tests are shown as examples. Markdown is supported. Required."
                  : "Markdown is supported: headings, lists, links, code blocks and tables. Required before you submit the course for review."
            }
          />
        )}
      </section>

      {lesson.kind === "code" && (
        <section aria-labelledby="exercise" className={section}>
          <h2 id="exercise" className="text-2xl">
            Code and tests
          </h2>
          <CodeExerciseForm key={lesson.id} lessonId={lesson.id} exercise={exercise} videoLessons={videoLessons} />
        </section>
      )}

      <section aria-labelledby="resources" className={section}>
        <h2 id="resources" className="text-2xl">
          Resources
        </h2>
        <ResourcesPanel key={lesson.id} courseId={id} lessonId={lesson.id} resources={resources} />
      </section>
    </div>
  );
}
