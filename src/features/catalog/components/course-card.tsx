import Link from "next/link";
import { Badge, Skeleton } from "@/components/ui";
import { CourseThumb } from "@/components/course-thumb";
import { cn } from "@/lib/cn";
import { formatDuration, LEVEL_LABEL } from "@/lib/format";
import { Rating } from "@/features/community/components/rating";
import type { CourseCardData } from "../queries";
import { TiltCard } from "./tilt-card";

const learnersFmt = new Intl.NumberFormat("en");

export function learnersLabel(count: number) {
  return `${learnersFmt.format(count)} ${count === 1 ? "learner" : "learners"}`;
}

/** One link per card: the title link's ::after covers the whole card, so the card is a single tab stop. */
export function CourseCard({ course, tilt = false }: { course: CourseCardData; tilt?: boolean }) {
  const lessons = course.lesson_count ?? 0;
  const card = (
    <article className="krx-lift relative flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-3 hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-(--focus)">
      <div className="krx-cover overflow-hidden rounded-card">
        <CourseThumb
          title={course.title}
          coverPath={course.cover_path}
          coverSeed={course.cover_seed}
          categoryName={course.category_name}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-1 pb-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {course.category_name && <Badge variant="accent">{course.category_name}</Badge>}
          <span>{LEVEL_LABEL[course.level]}</span>
          <Rating average={course.rating_avg} count={course.rating_count} className="ml-auto" />
        </div>
        <h3 className="line-clamp-2 text-lg">
          <Link
            href={`/courses/${course.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {course.title}
          </Link>
        </h3>
        {course.subtitle && <p className="line-clamp-2 text-sm text-muted">{course.subtitle}</p>}
        <p className="mt-auto pt-2 text-sm text-text">{course.instructor_name}</p>
        <p className="text-xs text-muted">
          {lessons} {lessons === 1 ? "lesson" : "lessons"}
          {course.duration_sec ? ` · ${formatDuration(course.duration_sec)}` : ""} · {learnersLabel(course.enrollment_count)}
        </p>
      </div>
    </article>
  );
  return tilt ? <TiltCard>{card}</TiltCard> : card;
}

export function CourseCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-3">
      <Skeleton className="aspect-video w-full" />
      <div className="flex flex-col gap-2 px-1 pb-1">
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
