import { ChevronDown, CircleHelp, CirclePlay, ClipboardList, CodeXml, FileText, Lock, type LucideIcon } from "lucide-react";
import { formatDuration, roundPartsToMinutes } from "@/lib/format";
import type { CourseDetail } from "../queries";
import { PreviewLessonButton } from "./preview-lesson";

const KIND: Record<CourseDetail["modules"][number]["lessons"][number]["kind"], { icon: LucideIcon; label: string }> = {
  video: { icon: CirclePlay, label: "Video" },
  article: { icon: FileText, label: "Reading" },
  quiz: { icon: CircleHelp, label: "Quiz" },
  code: { icon: CodeXml, label: "Coding exercise" },
  assignment: { icon: ClipboardList, label: "Assignment" },
};

/** One native <details> per module: keyboard and screen-reader support come for free, and it works without JavaScript. */
export function Syllabus({ modules }: { modules: CourseDetail["modules"] }) {
  // Round per module so the displayed module times add up to the course total shown above the syllabus.
  const totals = roundPartsToMinutes(modules.map((m) => m.lessons.reduce((sum, l) => sum + l.duration_sec, 0)));
  return (
    <div className="flex flex-col gap-3">
      {modules.map((module, index) => {
        const total = totals[index];
        return (
          <details key={module.id} open={index === 0} className="group rounded-card border border-border bg-surface">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <ChevronDown
                strokeWidth={1.5}
                aria-hidden="true"
                className="size-5 shrink-0 text-muted transition-transform duration-[var(--duration-fast)] group-open:rotate-180"
              />
              <span className="min-w-0 flex-1 font-semibold text-text">{module.title}</span>
              <span className="shrink-0 text-sm text-muted">
                {module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"}
                {total > 0 && <> · {formatDuration(total)}</>}
              </span>
            </summary>
            <ul className="border-t border-border">
              {module.lessons.map((lesson) => {
                const { icon: Icon, label } = KIND[lesson.kind];
                return (
                  <li
                    key={lesson.id}
                    className="flex items-center gap-2 border-b border-border px-3 py-3 last:border-b-0 sm:gap-3 sm:px-4"
                  >
                    <Icon strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />
                    <span className="min-w-0 flex-1 text-sm text-text">
                      <span className="sr-only">{label}: </span>
                      {lesson.title}
                    </span>
                    <span className="w-12 shrink-0 text-right sm:w-14 text-sm text-muted">{lesson.duration_sec > 0 ? formatDuration(lesson.duration_sec) : ""}</span>
                    <span className="flex w-28 shrink-0 justify-center">
                      {lesson.is_preview ? (
                        <PreviewLessonButton lessonId={lesson.id} title={lesson.title} />
                      ) : (
                        <>
                          <Lock strokeWidth={1.5} aria-hidden="true" className="size-4 text-muted" />
                          <span className="sr-only">Locked</span>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
