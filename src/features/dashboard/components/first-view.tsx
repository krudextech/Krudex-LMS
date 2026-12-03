"use client";

import { useEffect, useRef } from "react";
import { claimFirstView, classWhileAnimating, RINGS_SEEN_KEY } from "@/lib/first-view";

/** Marks the rings as seen on this device so they fill only the first time. The flag lands after the fill has played. */
export function RingsSeen() {
  useEffect(() => {
    try {
      localStorage.setItem(RINGS_SEEN_KEY, "1");
    } catch {
      // Blocked storage only means the rings may fill again next time.
    }
    const timer = setTimeout(() => {
      document.documentElement.dataset.ringsSeen = "";
    }, 400);
    return () => clearTimeout(timer);
  }, []);
  return null;
}

/** One shimmer sweep across the goal bar, the first time this device sees the goal passed in a given week. */
export function GoalShimmer({ weekStart, passed }: { weekStart: string; passed: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (passed && ref.current && claimFirstView(`krudex-goal-shimmer:${weekStart}`)) classWhileAnimating(ref.current, "krx-goal-shimmer");
  }, [passed, weekStart]);
  return <span ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full" />;
}
