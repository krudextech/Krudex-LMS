import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, CircleCheck, Lock } from "lucide-react";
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

/** Modules that open and close, with completion ticks; the module being studied starts open. Used in the docked rail and in the small-screen sheet. */
export function Curriculum({ slug, modules, currentId, doneIds, allUnlocked, onNavigate }: CurriculumProps) {
  const currentRef = useRef<HTMLAnchorElement>(null);
  // Ticks that appear after mount (a completion in this view) pulse; the ones already there stay still.
  // A pulsed tick drops its class once settled: a hidden-then-shown player would otherwise replay it.
  const [initialDone] = useState(doneIds);
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const settle = (id: string) => setSettled((s) => new Set(s).add(id));
  // A hidden route cancels its animations rather than ending them, and its state updates are deferred (React has no onAnimationCancel),
  // so on cancel the pulse is switched off on the icon itself.
  const navRef = useCallback((nav: HTMLElement | null) => {
    nav?.addEventListener("animationcancel", (e) => ((e.target as SVGElement).style.animation = "none"));
  }, []);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <nav ref={navRef} aria-label="Course curriculum">
      <ul className="flex flex-col gap-1">
        {modules.map((module) => {
          const doneCount = module.lessons.filter((l) => doneIds.has(l.id)).length;
          return (
            <li key={module.id}>
              <details open={module.lessons.some((l) => l.id === currentId)} className="group">
                <summary className="flex cursor-pointer list-none items-start gap-2 rounded-control px-2 py-2 text-sm hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                  <ChevronDown
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 -rotate-90 text-muted transition-transform duration-[var(--duration-fast)] group-open:rotate-0"
                  />
                  <span className="min-w-0 flex-1 break-words font-semibold text-text">{module.title}</span>
                  <span className={cn("shrink-0 tabular-nums", doneCount === module.lessons.length ? "text-success" : "text-muted")}>
                    {doneCount}/{module.lessons.length}
                    <span className="sr-only"> lessons complete</span>
                  </span>
                </summary>
                <ul className="mb-3 flex flex-col">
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
                            {lesson.durationSec > 0 && <span className="block text-xs text-muted">{formatDuration(lesson.durationSec)}</span>}
                          </span>
                          {done ? (
                            <>
                              <CircleCheck
                                strokeWidth={1.5}
                                aria-hidden="true"
                                className={cn(
                                  "mt-0.5 size-5 shrink-0 fill-success text-surface",
                                  !initialDone.has(lesson.id) && !settled.has(lesson.id) && "krx-tick-pop",
                                )}
                                onAnimationEnd={() => settle(lesson.id)}
                              />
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
              </details>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
