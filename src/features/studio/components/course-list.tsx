import Link from "next/link";
import { CircleAlert, Plus } from "lucide-react";
import { EmptyStudio } from "@/components/art";
import { CourseThumb } from "@/components/course-thumb";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/format";
import { staggerProps } from "@/lib/motion";
import type { StudioCourseRow } from "../queries";
import { STATUS_LABEL, StatusBadge } from "./status-badge";

export const STATUS_ORDER = ["draft", "in_review", "published", "archived"] as const;
export type StatusFilter = (typeof STATUS_ORDER)[number];

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

export function NewCourseButton() {
  return (
    <Button asChild>
      <Link href="/studio/courses/new">
        <Plus strokeWidth={1.5} aria-hidden="true" className="size-5" />
        New course
      </Link>
    </Button>
  );
}

export function StudioEmpty() {
  return (
    <EmptyState
      illustration={<EmptyStudio />}
      title="No courses yet"
      description="Start with a title, a category and a level. You can add modules, lessons and quizzes right after."
      action={
        <Button asChild>
          <Link href="/studio/courses/new">Create your first course</Link>
        </Button>
      }
      titleAs="h2"
    />
  );
}

function CourseRow({ course, index }: { course: StudioCourseRow; index: number }) {
  const stagger = staggerProps(index);
  const returned = course.status === "draft" && course.review_note;
  return (
    <li
      style={stagger.style}
      className={cn(
        "relative flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-3 transition-colors duration-[var(--duration-fast)] hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-(--focus) sm:flex-row sm:p-4",
        stagger.className,
      )}
    >
      <div className="w-full shrink-0 sm:w-48">
        <CourseThumb title={course.title} coverPath={course.cover_path} coverSeed={course.cover_seed} categoryName={course.category_name} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={course.status} />
          {course.category_name && <span className="text-xs text-muted">{course.category_name}</span>}
        </div>
        <h3 className="line-clamp-2 text-lg">
          <Link href={`/studio/courses/${course.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {plural(course.lesson_count, "lesson", "lessons")} · {plural(course.enrollment_count, "learner", "learners")} · Updated{" "}
          {formatRelative(course.updated_at)}
        </p>
        {returned && (
          <p className="flex items-start gap-2 rounded-control border border-warning bg-warning-soft px-3 py-2 text-sm text-text">
            <CircleAlert strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
            <span className="min-w-0">
              <span className="font-medium">Returned with a note: </span>
              {course.review_note}
            </span>
          </p>
        )}
      </div>
    </li>
  );
}

export function CourseList({ courses, filter }: { courses: StudioCourseRow[]; filter: StatusFilter | null }) {
  const counts = new Map<string, number>();
  for (const c of courses) counts.set(c.status, (counts.get(c.status) ?? 0) + 1);
  const shown = filter ? STATUS_ORDER.filter((s) => s === filter) : STATUS_ORDER;

  const tabs: { key: StatusFilter | null; label: string; count: number }[] = [
    { key: null, label: "All", count: courses.length },
    ...STATUS_ORDER.map((s) => ({ key: s, label: STATUS_LABEL(s), count: counts.get(s) ?? 0 })),
  ];

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Filter courses by status">
        <ul className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:thin]">
          {tabs.map((t) => (
            <li key={t.label} className="shrink-0">
              <Link
                href={t.key ? `/studio?status=${t.key}` : "/studio"}
                aria-current={t.key === filter ? "page" : undefined}
                className={cn(
                  "-mb-px block whitespace-nowrap border-b-2 border-transparent py-3 text-sm font-medium text-muted hover:text-text",
                  "aria-[current=page]:border-accent aria-[current=page]:text-text",
                )}
              >
                {t.label} <span className="text-muted">({t.count})</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {shown.every((s) => !counts.get(s)) ? (
        <p className="text-muted">You have no {filter ? STATUS_LABEL(filter).toLowerCase() : ""} courses.</p>
      ) : (
        shown.map((status) => {
          const rows = courses.filter((c) => c.status === status);
          if (rows.length === 0) return null;
          return (
            <section key={status} aria-labelledby={`group-${status}`} className="flex flex-col gap-4">
              <h2 id={`group-${status}`} className="text-xl">
                {STATUS_LABEL(status)} <span className="text-base font-normal text-muted">({rows.length})</span>
              </h2>
              <ul className="flex flex-col gap-4">
                {rows.map((c, i) => (
                  <CourseRow key={c.id} course={c} index={i} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}

export function CourseListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your courses" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full max-w-lg" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-3 sm:flex-row sm:p-4">
          <Skeleton className="aspect-video w-full sm:w-48" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
