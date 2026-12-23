import Link from "next/link";
import { CourseThumb } from "@/components/course-thumb";
import { Badge, ProgressBar } from "@/components/ui";
import { CourseCard, CourseGrid } from "@/features/catalog/components/course-card";
import { cn } from "@/lib/cn";
import { formatDate, lessonsLabel } from "@/lib/format";
import { staggerProps } from "@/lib/motion";
import type { CourseProgress, DashboardData } from "../queries";

const linkClass = "text-sm font-medium text-accent underline-offset-4 hover:underline";

function CourseRow({ course, index }: { course: CourseProgress; index: number }) {
  const stagger = staggerProps(index);
  const completed = Boolean(course.completedAt);
  const href = course.resumeLesson ? `/learn/${course.slug}/${course.resumeLesson.id}` : `/courses/${course.slug}`;
  return (
    <li
      style={stagger.style}
      className={cn("flex min-w-0 flex-wrap items-center gap-4 rounded-card border border-border bg-surface p-4 sm:flex-nowrap", stagger.className)}
    >
      <div className="w-24 shrink-0 max-sm:self-start sm:w-40">
        <CourseThumb title={course.title} coverPath={course.coverPath} coverSeed={course.coverSeed} categoryName={course.categoryName} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {completed ? (
            <Badge variant="success">Completed {formatDate(course.completedAt!)}</Badge>
          ) : (
            <Badge variant="accent">In progress</Badge>
          )}
          {course.status === "archived" && <Badge variant="warning">Archived</Badge>}
        </div>
        <h3 className="line-clamp-2 break-words text-lg">
          <Link href={`/my-learning/${course.slug}`} className="underline-offset-4 hover:underline">
            {course.title}
          </Link>
        </h3>
        <ProgressBar
          value={course.doneCount}
          max={Math.max(course.lessonCount, 1)}
          label={lessonsLabel(course.doneCount, course.lessonCount)}
          showLabel
        />
      </div>
      <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-2 max-sm:basis-full sm:w-40 sm:flex-col sm:items-end">
        {completed && course.certificateId && (
          <Link href={`/certificates/${course.certificateId}`} className={linkClass}>
            View certificate<span className="sr-only"> for {course.title}</span>
          </Link>
        )}
        <Link href={href} className={linkClass}>
          {completed ? "Review course" : "Resume"}
          <span className="sr-only"> {course.title}</span>
        </Link>
      </div>
    </li>
  );
}

export function CourseList({ courses }: { courses: CourseProgress[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {courses.map((c, i) => (
        <CourseRow key={c.courseId} course={c} index={i} />
      ))}
    </ul>
  );
}

const DASHBOARD_COURSES = 3;

/** The other courses in progress; the full list lives in My learning. */
export function MyCourses({ courses }: { courses: CourseProgress[] }) {
  const recent = [...courses].sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || b.lastTouchedAt.localeCompare(a.lastTouchedAt)).slice(0, DASHBOARD_COURSES);
  return (
    <section aria-labelledby="my-courses-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="my-courses-heading" className="text-2xl">
          My courses
        </h2>
        <Link href="/my-learning" className={linkClass}>
          {courses.length > recent.length ? `See all ${courses.length} courses` : "Go to My learning"}
        </Link>
      </div>
      <CourseList courses={recent} />
    </section>
  );
}

export function Recommended({ recommended }: { recommended: DashboardData["recommended"] }) {
  if (recommended.courses.length === 0) return null;
  return (
    <section aria-labelledby="recommended-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="recommended-heading" className="text-2xl">
          {recommended.byInterest ? "Recommended for you" : "Popular right now"}
        </h2>
        <Link href="/courses" className={linkClass}>
          Browse all courses
        </Link>
      </div>
      {/* Phones: one row that scrolls sideways. Two cards fill the row instead of leaving an empty third column. */}
      <CourseGrid
        className={cn(
          "max-sm:auto-cols-[85%] max-sm:grid-flow-col max-sm:snap-x max-sm:snap-mandatory max-sm:gap-4 max-sm:overflow-x-auto max-sm:pb-2",
          recommended.courses.length === 2 && "lg:grid-cols-2",
        )}
      >
        {recommended.courses.map((c) => (
          <CourseCard key={c.id} course={c} />
        ))}
      </CourseGrid>
    </section>
  );
}
