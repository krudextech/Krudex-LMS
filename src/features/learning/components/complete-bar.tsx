"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui";

type CompleteBarProps = {
  done: boolean;
  /** Resolves true when the server accepted the completion. */
  onComplete: () => Promise<boolean>;
  nextHref: string | null;
  nextTitle: string | null;
  /** Video lessons complete on their own at 90%, so the button is a quiet fallback there. */
  quiet?: boolean;
};

/** "Mark complete" until the lesson is done, then a confirmation and the way forward. */
export function CompleteBar({ done, onComplete, nextHref, nextTitle, quiet = false }: CompleteBarProps) {
  const [pending, setPending] = useState(false);
  // Only a completion during this mount draws; opening an already-done lesson shows the plain icon.
  // It reverts to the plain icon once drawn: the player stays mounted but hidden after navigating away, and un-hiding would replay a lingering animation.
  const [drawing, setDrawing] = useState(!done);
  // Hiding the route mid-draw (a quick J/K) cancels the animation instead of ending it, and un-hiding would replay it. React has no onAnimationCancel,
  // and a hidden route's effects are torn down and its state updates are deferred, so on cancel the animation is switched off on the element itself.
  const cancelRef = useCallback((svg: SVGSVGElement | null) => {
    svg?.addEventListener("animationcancel", () => svg.querySelectorAll<SVGElement>("[pathLength]").forEach((el) => (el.style.animation = "none")));
  }, []);

  if (done) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-4">
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
          {!drawing ? (
            <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-5" />
          ) : (
            <svg ref={cancelRef} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="krx-draw krx-check size-5 [--krx-draw-duration:150ms]">
              <circle cx="12" cy="12" r="10" pathLength={1} />
              <path d="m9 12 2 2 4-4" pathLength={1} className="[--krx-delay:100ms]" onAnimationEnd={() => setDrawing(false)} />
            </svg>
          )}
          Lesson complete
        </p>
        {nextHref && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            {nextTitle && <p className="min-w-0 break-words text-sm text-muted">Up next: {nextTitle}</p>}
            <Button asChild>
              <Link href={nextHref}>Next lesson</Link>
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <Button
        variant={quiet ? "secondary" : "primary"}
        loading={pending}
        onClick={async () => {
          setPending(true);
          await onComplete();
          setPending(false);
        }}
      >
        Mark complete
      </Button>
    </div>
  );
}
