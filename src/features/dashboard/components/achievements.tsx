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
    <Card as="section" aria-labelledby="badges-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="badges-heading" className="text-xl">
          Badges
        </h2>
        <p className="text-sm text-muted">
          {badges.filter((b) => b.earned).length} of {badges.length} earned
        </p>
      </div>
      <ul className="flex flex-col gap-4">
        {badges.map((b) => {
          const Art = ART[b.id];
          return (
            <li key={b.id} className="flex min-w-0 items-center gap-3">
              <Art earned={b.earned} className="size-12 shrink-0" />
              <div className="flex min-w-0 flex-col">
                <h3 className="text-sm">{b.title}</h3>
                <p className={b.earned ? "text-sm font-medium text-success" : "text-sm text-muted"}>{b.earned ? "Earned" : b.howToEarn}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function RecentCertificates({ certificates }: { certificates: DashboardData["certificates"] }) {
  if (certificates.total === 0) return null;
  return (
    <Card as="section" aria-labelledby="certificates-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="certificates-heading" className="text-xl">
          Certificates
        </h2>
        <Link href="/certificates" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          View all<span className="sr-only"> certificates</span>
        </Link>
      </div>
      <ul className="-mb-2 divide-y divide-border">
        {certificates.recent.map((c) => (
          <li key={c.id}>
            <Link href={`/certificates/${c.id}`} className="flex min-w-0 flex-col py-2 underline-offset-4 hover:underline">
              <span className="min-w-0 break-words text-sm font-medium text-text">{c.courseTitle}</span>
              <span className="shrink-0 text-sm text-muted">Issued {formatDate(c.issuedAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
