import Link from "next/link";
import { Card, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDate, formatRelative } from "@/lib/format";
import {
  REPORT_RANGES,
  getPlatformReport,
  getRecentActivity,
  parseReportRange,
  type ReportRange,
} from "../queries";
import { SignupsChart } from "./signups-chart";

const n = (v: number) => v.toLocaleString("en");

function Stat({
  label,
  children,
  note,
}: {
  label: string;
  children: React.ReactNode;
  note?: string;
}) {
  return (
    <Card as="div" className="flex flex-col gap-1 p-4 sm:p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-semibold tabular-nums text-text">
        {children}
      </dd>
      {note && <dd className="text-xs text-muted">{note}</dd>}
    </Card>
  );
}

function RangePicker({ active }: { active: ReportRange }) {
  return (
    <nav aria-label="Date range">
      <ul className="flex flex-wrap gap-2">
        {(Object.keys(REPORT_RANGES) as ReportRange[]).map((key) => (
          <li key={key}>
            <Link
              href={
                key === "30d" ? "/admin/reports" : `/admin/reports?range=${key}`
              }
              aria-current={key === active ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center rounded-control border px-4 text-sm font-medium",
                key === active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border-strong bg-surface text-text hover:bg-surface-2",
              )}
            >
              {REPORT_RANGES[key].label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Reads searchParams and the session, so render inside <Suspense>. */
export async function ReportsView({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // getPlatformReport reads the current time, which must happen at request time, not during prerender.
  const range = parseReportRange(await searchParams);
  const [report, activity] = await Promise.all([
    getPlatformReport(range),
    getRecentActivity(25),
  ]);

  return (
    <>
      <div className="flex flex-col gap-3">
        <RangePicker active={range} />
        <p className="text-sm text-muted">
          Showing {formatDate(report.from)} to {formatDate(report.to)}.
        </p>
      </div>

      <section
        aria-labelledby="summary-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="summary-heading" className="sr-only">
          Summary
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="New learners">{n(report.newLearners)}</Stat>
          <Stat label="Enrollments">{n(report.enrollments)}</Stat>
          <Stat label="Completions">{n(report.completions)}</Stat>
          <Card as="div" className="flex flex-col gap-1 p-4 sm:p-4">
            <dt className="text-sm text-muted">Active learners</dt>
            <dd className="flex flex-wrap items-baseline gap-x-2 text-3xl font-semibold tabular-nums text-text">
              {n(report.active7d)}{" "}
              <span className="text-sm font-normal text-muted">in 7 days</span>
            </dd>
            <dd className="text-sm text-muted">
              <span className="font-medium tabular-nums text-text">
                {n(report.active30d)}
              </span>{" "}
              in 30 days
            </dd>
          </Card>
        </dl>
        <p className="text-sm text-muted">
          Active learners are counted up to today, whatever range is chosen.
        </p>
      </section>

      <section
        aria-labelledby="signups-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="signups-heading" className="text-2xl">
          Signups per week
        </h2>
        <Card>
          <SignupsChart data={report.signups} />
        </Card>
      </section>

      <section aria-labelledby="top-heading" className="flex flex-col gap-4">
        <h2 id="top-heading" className="text-2xl">
          Top courses
        </h2>
        {report.topCourses.length === 0 ? (
          <p className="text-sm text-muted">No courses are published yet.</p>
        ) : (
          <div className="overflow-x-auto [scrollbar-width:thin] rounded-card border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Published and archived courses with the most enrollments, all time
              </caption>
              <thead className="border-b border-border bg-surface-2 text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Course
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Enrollments
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Completions
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Completion rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.topCourses.map((c) => (
                  <tr key={c.id}>
                    <td className="min-w-48 px-4 py-3">
                      {c.status === "archived" ? (
                        <span className="break-words font-medium">
                          {c.title} <span className="font-normal text-muted">(archived)</span>
                        </span>
                      ) : (
                        <Link
                          href={`/courses/${c.slug}`}
                          className="break-words font-medium text-accent underline-offset-4 hover:underline"
                        >
                          {c.title}
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {n(c.enrollments)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {n(c.completions)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {c.enrollments > 0
                        ? `${Math.round((c.completions / c.enrollments) * 100)}%`
                        : "No enrollments"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-sm text-muted">
          Enrollments and completions here are all-time totals, not limited to
          the range.
        </p>
      </section>

      <section
        aria-labelledby="activity-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="activity-heading" className="text-2xl">
          Recent admin activity
        </h2>
        {activity.length === 0 ? (
          <p className="text-sm text-muted">
            Nothing has been recorded yet. Role changes, suspensions and
            moderation decisions show up here.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {activity.map((a) => (
              <li
                key={a.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <p className="min-w-0 break-words text-sm text-text">
                  <span className="font-medium">{a.actor}</span> {a.action}
                  {a.target && (
                    <>
                      : <span className="font-medium">{a.target}</span>
                    </>
                  )}
                  {a.detail && (
                    <span className="text-muted"> ({a.detail})</span>
                  )}
                </p>
                <time
                  dateTime={a.at}
                  title={formatDate(a.at)}
                  className="shrink-0 text-sm text-muted"
                >
                  {formatRelative(a.at)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function ReportsViewSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading reports"
      className="flex flex-col gap-8"
    >
      <Skeleton className="h-10 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
