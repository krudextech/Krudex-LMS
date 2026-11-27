import type { ReactNode } from "react";
import { SkipLink } from "@/components/shell/skip-link";

// The player owns the whole viewport, so it has no AppShell. Static: the session is read in the pages, inside Suspense.
export default function PlayerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      {children}
    </>
  );
}
