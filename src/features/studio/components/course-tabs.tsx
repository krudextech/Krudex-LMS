"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const tabClass =
  "-mb-px block whitespace-nowrap border-b-2 border-transparent py-3 text-sm font-medium text-muted hover:text-text " +
  "aria-[current=page]:border-accent aria-[current=page]:text-text";

type Tab = { href: string; label: string; match: string[] };

function Tabs({ tabs, pathname }: { tabs: Tab[]; pathname: string | null }) {
  return (
    <ul className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:thin]">
      {tabs.map((t) => {
        const active = pathname !== null && t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
        return (
          <li key={t.href} className="shrink-0">
            <Link href={t.href} aria-current={active ? "page" : undefined} className={cn(tabClass)}>
              {t.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveTabs({ tabs }: { tabs: Tab[] }) {
  return <Tabs tabs={tabs} pathname={usePathname()} />;
}

/** The pathname is request data under cacheComponents, so the active tab streams in behind Suspense. */
export function CourseTabs({ courseId }: { courseId: string }) {
  const base = `/studio/courses/${courseId}`;
  const tabs: Tab[] = [
    { href: `${base}/curriculum`, label: "Curriculum", match: [`${base}/curriculum`, `${base}/lessons`] },
    { href: `${base}/settings`, label: "Settings", match: [`${base}/settings`] },
    { href: `${base}/announcements`, label: "Announcements", match: [`${base}/announcements`] },
    { href: `${base}/students`, label: "Students", match: [`${base}/students`] },
    { href: `${base}/analytics`, label: "Analytics", match: [`${base}/analytics`] },
  ];
  return (
    <nav aria-label="Course sections">
      <Suspense fallback={<Tabs tabs={tabs} pathname={null} />}>
        <ActiveTabs tabs={tabs} />
      </Suspense>
    </nav>
  );
}
