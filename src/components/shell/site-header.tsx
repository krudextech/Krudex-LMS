import type { ReactNode } from "react";
import { HeaderSearch } from "@/features/catalog/components/header-search";
import { Wordmark } from "./wordmark";

type SiteHeaderProps = {
  home: string;
  /** Main links, shown beside the wordmark. */
  nav: ReactNode;
  /** Right-hand side, after search: log in and sign up, or notifications and the account menu. */
  children: ReactNode;
  /** Marks the page as public, which makes it dark unless the visitor chose light (tokens.css). */
  publicDark?: boolean;
};

/** The one header of the public and learner pages, so nothing moves when a signed-in learner opens the catalog. */
export function SiteHeader({ home, nav, children, publicDark }: SiteHeaderProps) {
  return (
    <header data-public-dark={publicDark ? "" : undefined} className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 lg:gap-8">
        <Wordmark href={home} className="text-3xl" />
        {nav}
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <HeaderSearch />
          {children}
        </div>
      </div>
    </header>
  );
}
