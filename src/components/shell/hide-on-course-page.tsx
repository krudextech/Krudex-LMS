"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** A course page has its own bar at the bottom of a phone screen (enroll or continue); a second one would cover it. Render inside <Suspense>. */
export function HideOnCoursePage({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/courses/") ? null : children;
}
