import type { ReactNode } from "react";
import { HeroMark } from "@/components/art";
import { SkipLink } from "@/components/shell/skip-link";
import { Tagline, Wordmark } from "@/components/shell/wordmark";
import { Card } from "@/components/ui";

// Static on purpose: no session reads, so every auth page prerenders its shell.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div data-public-dark="" className="flex min-h-dvh bg-bg">
      <SkipLink />
      <div className="flex min-w-0 flex-1 flex-col px-4 py-6 sm:px-8">
        <header>
          <Wordmark className="text-3xl" />
        </header>
        <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 focus:outline-none">
          <Card>{children}</Card>
        </main>
      </div>
      <div className="hidden w-1/2 max-w-xl flex-col justify-center gap-8 border-l border-border bg-surface p-12 lg:flex">
        <HeroMark className="aspect-[4/3] w-full max-w-md" />
        <p className="max-w-prose font-display text-2xl text-text">Learn at your own pace. Pick up where you left off, one lesson at a time.</p>
        <Tagline className="krx-hero-tagline" />
      </div>
    </div>
  );
}
