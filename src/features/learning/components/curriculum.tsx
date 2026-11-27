import Link from "next/link";
import { useEffect, useRef } from "react";
import { CircleCheck, Lock } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import type { PlayerData } from "../queries";
import { LESSON_KIND } from "./lesson-kind";

type CurriculumProps = {
  slug: string;
  modules: PlayerData["modules"];
  currentId: string;
  doneIds: ReadonlySet<string>;
  /** False when only free-preview lessons can be opened. */
  allUnlocked: boolean;
  onNavigate?: () => void;
};

/** Module and lesson list with completion ticks. Used in the docked rail and in the small-screen sheet. */
export function Curriculum({ slug, modules, currentId, doneIds, allUnlocked, onNavigate }: CurriculumProps) {
  const currentRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <nav aria-label="Course curriculum">
      <ul className="flex flex-col gap-6">
        {modules.map((module) => (
          <li key={module.id}>
            <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-muted">{module.title}</p>
            <ul className="flex flex-col">
              {module.lessons.map((lesson) => {
                const current = lesson.id === currentId;
                const done = doneIds.has(lesson.id);
                const locked = !allUnlocked && !lesson.isPreview;
                const { Icon, label } = LESSON_KIND[lesson.kind];
                return (
                  <li key={lesson.id}>
                    <Link
                      ref={current ? currentRef : undefined}
                      href={`/learn/${slug}/${lesson.id}`}
                      aria-current={current ? "page" : undefined}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-start gap-3 rounded-r-control border-l-2 border-transparent px-2 py-2 text-sm hover:bg-surface-2",
                        current && "border-accent bg-accent-soft hover:bg-accent-soft",
                      )}
                    >
                      <Icon strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block break-words text-text", current && "font-medium")}>
                          <span className="sr-only">{label}: </span>
                          {lesson.title}
                        </span>
                        {lesson.durationSec > 0 && (
                          <span className="block text-xs text-muted">{formatDuration(lesson.durationSec)}</span>
                        )}
                      </span>
                      {done ? (
                        <>
                          <CircleCheck strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-5 shrink-0 fill-success text-surface" />
                          <span className="sr-only">Completed</span>
                        </>
                      ) : locked ? (
                        <>
                          <Lock strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                          <span className="sr-only">Enroll to unlock</span>
                        </>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
