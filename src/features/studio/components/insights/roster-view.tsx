import Link from "next/link";
import { Download, Search } from "lucide-react";
import { EmptyStudio } from "@/components/art";
import { Avatar, Badge, Button, EmptyState, Field, Input, Pagination, ProgressBar, Select, Skeleton } from "@/components/ui";
import { formatDate, formatRelative } from "@/lib/format";
import { getRoster, type RosterLearner, type RosterParams } from "../../insights-queries";

const SORT_LABEL = { active: "Last active", progress: "Progress", name: "Name" } as const;

function Status({ learner }: { learner: RosterLearner }) {
  if (learner.completedAt) return <Badge dot variant="success">Completed {formatDate(learner.completedAt)}</Badge>;
  return learner.hasStarted ? <Badge dot variant="accent">In progress</Badge> : <Badge dot>Not started</Badge>;
}

function Progress({ learner }: { learner: RosterLearner }) {
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={learner.progress} label={`${learner.name}'s progress`} className="w-24 min-w-0 flex-1 md:flex-none" />
      <span aria-hidden="true" className="w-10 text-sm tabular-nums text-text">
        {learner.progress}%
      </span>
    </div>
  );
}

const lastActive = (l: RosterLearner) =>
  l.lastActive ? <span title={formatDate(l.lastActive)}>{formatRelative(l.lastActive)}</span> : "Never";

const quizAverage = (l: RosterLearner) =>
  l.quizAverage === null ? (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">No quiz attempts</span>
    </>
  ) : (
    `${l.quizAverage}%`
  );

function Person({ learner }: { learner: RosterLearner }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={learner.name} src={learner.avatarUrl} alt="" size="sm" />
      <span className="min-w-0 break-words font-medium text-text md:truncate" title={learner.name}>
        {learner.name}
      </span>
    </div>
  );
}

/** Roster for one course (PRD P-20). Reads the session, so render behind loading.tsx or <Suspense>. */
export async function RosterView({ courseId, params }: { courseId: string; params: RosterParams }) {
  const { course, learners, total, enrolledTotal, page, pageCount } = await getRoster(courseId, params);
  const base = `/studio/courses/${course.id}/students`;
  const href = (p: number) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.sort !== "active") qs.set("sort", params.sort);
    if (p > 1) qs.set("page", String(p));
    return qs.size ? `${base}?${qs}` : base;
  };

  if (enrolledTotal === 0) {
    return (
      <EmptyState
        titleAs="h2"
        illustration={<EmptyStudio />}
        title="No learners yet"
        description="Learners show up here as soon as they enroll, with their progress and quiz results."
        action={
          <Button asChild variant="secondary">
            <Link href={`/courses/${course.slug}`}>View the public course page</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 aria-live="polite" className="text-xl font-semibold text-text">
          {params.q
            ? `${total} of ${enrolledTotal} learners`
            : `${enrolledTotal.toLocaleString("en")} ${enrolledTotal === 1 ? "learner" : "learners"}`}
        </h2>
        <Button asChild variant="secondary">
          <a href={`${base}/export`} download>
            <Download strokeWidth={1.5} aria-hidden="true" className="size-5" />
            Export CSV
          </a>
        </Button>
      </div>

      <form method="get" role="search" aria-label="Search learners" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Search by name" className="min-w-0 flex-1">
          <Input type="search" name="q" defaultValue={params.q} maxLength={100} placeholder="Start typing a name" />
        </Field>
        <Field label="Sort by" className="sm:w-48">
          <Select name="sort" defaultValue={params.sort}>
            {Object.entries(SORT_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" variant="secondary">
          <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Search
        </Button>
      </form>

      {total === 0 ? (
        <EmptyState
          titleAs="h3"
          title={`No learners named “${params.q}”`}
          description="Check the spelling, or clear the search to see everyone."
          action={
            <Button asChild variant="secondary">
              <Link href={base}>Clear search</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto [scrollbar-width:thin] rounded-card border border-border md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Learners enrolled in {course.title}</caption>
              <thead className="bg-surface-2 text-xs uppercase tracking-wider text-muted">
                <tr>
                  {["Learner", "Enrolled", "Progress", "Last active", "Quiz average", "Status"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2 text-xs font-medium uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {learners.map((l) => (
                  <tr key={l.userId} className="hover:bg-surface-2">
                    <th scope="row" className="max-w-56 px-4 py-2.5 font-normal">
                      <Person learner={l} />
                    </th>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(l.enrolledAt)}</td>
                    <td className="px-4 py-2.5">
                      <Progress learner={l} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{lastActive(l)}</td>
                    <td className="px-4 py-2.5 tabular-nums text-text">{quizAverage(l)}</td>
                    <td className="px-4 py-2.5">
                      <Status learner={l} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul aria-label={`Learners enrolled in ${course.title}`} className="flex flex-col gap-3 md:hidden">
            {learners.map((l) => (
              <li key={l.userId} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <Person learner={l} />
                  <span className="shrink-0">
                    <Status learner={l} />
                  </span>
                </div>
                <Progress learner={l} />
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  <div className="flex min-w-0 flex-col">
                    <dt className="text-xs text-muted">Enrolled</dt>
                    <dd className="text-text">{formatDate(l.enrolledAt)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <dt className="text-xs text-muted">Last active</dt>
                    <dd className="text-text">{lastActive(l)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <dt className="text-xs text-muted">Quiz average</dt>
                    <dd className="text-text">{quizAverage(l)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          <Pagination page={page} pageCount={pageCount} hrefFor={href} />
        </>
      )}
    </div>
  );
}

export function RosterSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading learners" className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
