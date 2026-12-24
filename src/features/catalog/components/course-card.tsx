import Link from "next/link";
import { Skeleton } from "@/components/ui";
import { CourseThumb } from "@/components/course-thumb";
import { cn } from "@/lib/cn";
import { formatDuration, topicAndLevel } from "@/lib/format";
import { Rating } from "@/features/community/components/rating";
import type { CourseCardData } from "../queries";
import { TiltCard } from "./tilt-card";

/** One link per card: the title link's ::after covers the whole card, so the card is a single tab stop. */
export function CourseCard({ course, tilt = false }: { course: CourseCardData; tilt?: boolean }) {
  const lessons = course.lesson_count ?? 0;
  const card = (
    <article className="krx-lift relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-(--focus)">
      <div className="krx-cover overflow-hidden">
        <CourseThumb
          title={course.title}
          coverPath={course.cover_path}
          coverSeed={course.cover_seed}
          categoryName={course.category_name}
          className="rounded-none"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2 text-sm text-muted">
          <span className="min-w-0">{topicAndLevel(course.category_name, course.level)}</span>
          <Rating average={course.rating_avg} count={course.rating_count} className="shrink-0" />
        </div>
        <h3 className="line-clamp-2 text-lg leading-snug">
          <Link
            href={`/courses/${course.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {course.title}
          </Link>
        </h3>
        {course.subtitle && <p className="line-clamp-2 text-sm text-muted">{course.subtitle}</p>}
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 pt-3 text-sm">
          <p className="text-text">{course.instructor_name}</p>
          <p className="text-muted">
            {lessons} {lessons === 1 ? "lesson" : "lessons"}
            {course.duration_sec ? `, ${formatDuration(course.duration_sec)}` : ""}
          </p>
        </div>
      </div>
    </article>
  );
  return tilt ? <TiltCard>{card}</TiltCard> : card;
}

export function CourseCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-border bg-surface">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function CourseGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>{children}</div>;
}

export function CourseGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <CourseCardSkeleton key={i} />
      ))}
    </div>
  );
}
