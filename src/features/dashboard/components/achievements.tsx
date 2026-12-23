import Link from "next/link";
import type { ComponentType } from "react";
import { BadgeCourseComplete, BadgeFirstLesson, BadgePerfectQuiz, BadgeStreak7, type BadgeProps } from "@/components/art";
import { Card } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { BadgeId, BadgeStatus } from "../badges";
import type { DashboardData } from "../queries";

const ART: Record<BadgeId, ComponentType<BadgeProps>> = {
  "first-lesson": BadgeFirstLesson,
  "streak-7": BadgeStreak7,
  "perfect-quiz": BadgePerfectQuiz,
  "course-complete": BadgeCourseComplete,
};

export function Badges({ badges }: { badges: BadgeStatus[] }) {
  return (
    <section aria-labelledby="badges-heading" className="flex flex-col gap-4">
      <h2 id="badges-heading" className="text-2xl">
        Badges
      </h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {badges.map((b) => {
          const Art = ART[b.id];
          return (
            <li key={b.id} className="flex min-w-0 flex-col items-start gap-3 rounded-card border border-border bg-surface p-3 sm:flex-row sm:gap-4 sm:p-4">
              <Art earned={b.earned} className="size-12 shrink-0 sm:size-16" />
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="text-base">{b.title}</h3>
                <p className={b.earned ? "text-sm font-medium text-success" : "text-sm text-muted"}>
                  {b.earned ? "Earned" : `Locked. ${b.howToEarn}`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function RecentCertificates({ certificates }: { certificates: DashboardData["certificates"] }) {
  if (certificates.total === 0) return null;
  return (
    <section aria-labelledby="certificates-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="certificates-heading" className="text-2xl">
          Recent certificates
        </h2>
        <Link href="/certificates" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          View all certificates
        </Link>
      </div>
      <Card className="p-0 sm:p-0">
        <ul className="divide-y divide-border">
          {certificates.recent.map((c) => (
            <li key={c.id}>
              <Link
                href={`/certificates/${c.id}`}
                className="flex min-w-0 flex-col gap-1 px-4 py-3 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
              >
                <span className="min-w-0 break-words font-medium text-text">{c.courseTitle}</span>
                <span className="shrink-0 text-sm text-muted">Issued {formatDate(c.issuedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
