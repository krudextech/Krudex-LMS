import Link from "next/link";
import { ArrowLeft, Filter } from "lucide-react";
import { EmptyGrading } from "@/components/art";
import { Avatar, Badge, Button, Card, EmptyState, Field, Select, Skeleton } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/cn";
import { formatDate, formatRelative } from "@/lib/format";
import { getGradingQueue, getSubmission, parseGradingParams, type GradingParams, type QueueItem } from "./grading-data";
import { GradeForm } from "./grade-form";
import { SubmissionFile } from "./submission-file";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function hrefFor({ course, view, selected }: GradingParams) {
  const qs = new URLSearchParams();
  if (course) qs.set("course", course);
  if (view === "graded") qs.set("view", "graded");
  if (selected) qs.set("s", selected);
  return qs.size ? `/studio/grading?${qs}` : "/studio/grading";
}

function Row({ item, params, current }: { item: QueueItem; params: GradingParams; current: boolean }) {
  return (
    <li>
      <Link
        href={hrefFor({ ...params, selected: item.id })}
        aria-current={current ? "true" : undefined}
        className={cn("flex min-w-0 items-start gap-3 px-4 py-3 hover:bg-surface-2", current && "bg-accent-soft hover:bg-accent-soft")}
      >
        <Avatar name={item.learner.name} src={item.learner.avatarUrl} alt="" size="sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-text">{item.learner.name}</span>
          <span className="truncate text-sm text-muted">{item.lessonTitle}</span>
          <span className="truncate text-xs text-muted">{item.courseTitle}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted">
          {item.grade !== null && <Badge variant="success">{item.grade}/100</Badge>}
          <time dateTime={item.gradedAt ?? item.submittedAt} title={formatDate(item.gradedAt ?? item.submittedAt)}>
            {formatRelative(item.gradedAt ?? item.submittedAt)}
          </time>
        </span>
      </Link>
    </li>
  );
}

type Detail = NonNullable<Awaited<ReturnType<typeof getSubmission>>>;

function SubmissionPanel({ detail, nextHref, backHref }: { detail: Detail; nextHref?: string; backHref: string }) {
  return (
    <Card as="section" aria-labelledby="submission-heading" className="flex min-w-0 flex-col gap-6">
      <Link href={backHref} className="inline-flex w-fit items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline lg:hidden">
        <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
        Back to the queue
      </Link>

      <header className="flex min-w-0 items-start gap-3">
        <Avatar name={detail.learner.name} src={detail.learner.avatarUrl} alt="" />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="submission-heading" className="break-words text-2xl text-text">
            {detail.learner.name}
          </h2>
          <p className="break-words text-sm text-muted">
            {detail.lessonTitle} · {detail.courseTitle}
          </p>
          <p className="text-sm text-muted">
            Submitted <time dateTime={detail.submittedAt} title={formatDate(detail.submittedAt)}>{formatRelative(detail.submittedAt)}</time>
            {detail.status === "graded" && detail.gradedAt && (
              <>
                {" · "}Graded <time dateTime={detail.gradedAt} title={formatDate(detail.gradedAt)}>{formatRelative(detail.gradedAt)}</time>
              </>
            )}
          </p>
        </div>
      </header>

      {detail.brief && (
        <details className="rounded-control border border-border px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-text">Assignment brief</summary>
          <Markdown className="mt-3 text-sm [&_h2]:text-lg [&_h3]:text-base">{detail.brief}</Markdown>
        </details>
      )}

      <div className="flex flex-col gap-3">
        <h3 className="text-base font-semibold text-text">Submission</h3>
        {detail.bodyText && (
          // Learner input: plain text with line breaks kept, never Markdown or HTML.
          <p className="whitespace-pre-wrap break-words rounded-control bg-surface-2 p-4 font-mono text-sm text-text">{detail.bodyText}</p>
        )}
        {detail.fileName && <SubmissionFile submissionId={detail.id} name={detail.fileName} />}
        {!detail.bodyText && !detail.fileName && <p className="text-sm text-muted">This submission has no text or file.</p>}
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <h3 className="text-base font-semibold text-text">{detail.status === "graded" ? "Grade and feedback" : "Grade this submission"}</h3>
        <GradeForm
          key={detail.id}
          submissionId={detail.id}
          learnerName={detail.learner.name}
          initialGrade={detail.grade}
          initialFeedback={detail.feedback}
          nextHref={nextHref}
        />
      </div>
    </Card>
  );
}

/** The grading queue (PRD P-19): list on the left, submission on the right; below 1024px they are two steps. */
export async function GradingView({ searchParams }: { searchParams: SearchParams }) {
  const params = parseGradingParams(await searchParams);
  const queue = await getGradingQueue(params);
  // Desktop opens the first submission by default; phones show the list until one is chosen (`s` in the URL).
  const selectedId = params.selected ?? queue.items[0]?.id;
  const detail = selectedId ? await getSubmission(selectedId) : null;
  const queueHref = hrefFor({ ...params, selected: undefined });

  let nextHref: string | undefined;
  if (params.view === "queue" && detail?.status === "submitted") {
    const at = queue.items.findIndex((i) => i.id === detail.id);
    const next = queue.items.find((item, n) => n > at && item.id !== detail.id) ?? queue.items.find((item) => item.id !== detail.id);
    nextHref = hrefFor({ ...params, selected: next?.id });
  }

  const tab = (view: GradingParams["view"], label: string) => (
    <Link
      href={hrefFor({ course: params.course, view })}
      aria-current={params.view === view ? "page" : undefined}
      className="-mb-px border-b-2 border-transparent py-3 text-sm font-medium text-muted hover:text-text aria-[current=page]:border-accent aria-[current=page]:text-text"
    >
      {label}
    </Link>
  );

  const listEmpty = queue.items.length === 0;
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Grading</h1>
        <p className="max-w-prose text-muted">Submissions from learners in your courses, oldest first so no one waits longest.</p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <nav aria-label="Submission status" className="flex gap-6 border-b border-border">
          {tab("queue", `Ungraded (${queue.ungradedTotal})`)}
          {tab("graded", "Graded")}
        </nav>
        {queue.courses.length > 1 && (
          <form method="get" action="/studio/grading" role="search" aria-label="Filter by course" className="flex items-end gap-2">
            {params.view === "graded" && <input type="hidden" name="view" value="graded" />}
            <Field label="Course" className="min-w-0 flex-1 sm:w-64">
              <Select name="course" defaultValue={params.course ?? ""}>
                <option value="">All courses</option>
                {queue.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Button type="submit" variant="secondary">
              <Filter strokeWidth={1.5} aria-hidden="true" className="size-5" />
              Filter
            </Button>
          </form>
        )}
      </div>

      {listEmpty && !params.selected ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptyGrading />}
          title={params.view === "queue" ? "You're all caught up" : "Nothing graded yet"}
          description={
            params.view === "queue"
              ? "New submissions appear here as learners hand in assignments, oldest first."
              : "Graded submissions appear here once you send a grade."
          }
          action={
            params.view === "queue" ? undefined : (
              <Button asChild variant="secondary">
                <Link href={hrefFor({ course: params.course, view: "queue" })}>See ungraded submissions</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className={cn("flex min-w-0 flex-col gap-2", params.selected && "max-lg:hidden")}>
            <h2 className="text-sm font-medium text-muted" aria-live="polite">
              {params.view === "queue"
                ? queue.ungradedTotal > queue.items.length
                  ? `Showing the oldest ${queue.items.length} of ${queue.ungradedTotal} ungraded`
                  : `${queue.items.length} ungraded`
                : `Last ${queue.items.length} graded`}
            </h2>
            {listEmpty ? (
              <p className="rounded-card border border-border px-4 py-6 text-sm text-muted">Nothing in this list.</p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {queue.items.map((item) => (
                  <Row key={item.id} item={item} params={params} current={item.id === selectedId} />
                ))}
              </ul>
            )}
          </div>

          <div className={cn("min-w-0", !params.selected && "max-lg:hidden")}>
            {detail ? (
              <SubmissionPanel detail={detail} nextHref={nextHref} backHref={queueHref} />
            ) : (
              <EmptyState
                titleAs="h2"
                title="That submission isn't available"
                description="It may belong to another instructor's course, or it was removed."
                action={
                  <Button asChild variant="secondary">
                    <Link href={queueHref}>Back to the queue</Link>
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function GradingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading submissions" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">Grading</h1>
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-11 w-64" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-96 w-full max-lg:hidden" />
      </div>
    </div>
  );
}
