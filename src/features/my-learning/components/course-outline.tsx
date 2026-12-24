import Link from "next/link";
import { ChevronDown, Circle, CircleCheck } from "lucide-react";
import { LESSON_KIND } from "@/features/learning/components/lesson-kind";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import type { OutlineModule } from "../queries";

/** Every lesson of a course the learner is enrolled in, one tap away. The module with the next lesson starts open. */
export function CourseOutline({ slug, modules, nextLessonId }: { slug: string; modules: OutlineModule[]; nextLessonId: string | null }) {
  if (modules.length === 0) return <p className="text-muted">This course has no lessons yet.</p>;
  return (
    <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {modules.map((module) => {
        const done = module.lessons.filter((l) => l.done).length;
        const complete = module.lessons.length > 0 && done === module.lessons.length;
        return (
          <li key={module.id}>
            <details open={module.lessons.some((l) => l.id === nextLessonId)} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 flex-1 break-words text-base">{module.title}</h3>
                <span className={cn("shrink-0 text-sm tabular-nums", complete ? "text-success" : "text-muted")}>
                  {done} of {module.lessons.length}
                  <span className="sr-only"> lessons complete</span>
                </span>
                <ChevronDown
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted transition-transform duration-[var(--duration-fast)] group-open:rotate-180"
                />
              </summary>
              <ul className="pb-2">
                {module.lessons.map((lesson) => {
                  const next = lesson.id === nextLessonId;
                  const Status = lesson.done ? CircleCheck : Circle;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/learn/${slug}/${lesson.id}`}
                        className={cn("flex items-center gap-3 px-4 py-2 text-sm hover:bg-surface-2 focus-visible:-outline-offset-2", next && "bg-accent-soft hover:bg-accent-soft")}
                      >
                        <Status strokeWidth={1.5} aria-hidden="true" className={cn("size-5 shrink-0", lesson.done ? "text-success" : "text-border-strong")} />
                        <span className="min-w-0 flex-1 break-words text-text">
                          {lesson.title}
                          {lesson.done && <span className="sr-only">, completed</span>}
                        </span>
                        {next && <span className="shrink-0 font-medium text-accent">Up next</span>}
                        <span className="shrink-0 text-right text-muted">
                          <span className="max-sm:sr-only">{LESSON_KIND[lesson.kind].label}</span>
                          {lesson.durationSec > 0 && <span className="ml-2 inline-block w-14">{formatDuration(lesson.durationSec)}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
