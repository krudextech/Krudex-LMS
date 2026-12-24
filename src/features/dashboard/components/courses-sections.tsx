import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { CourseThumb } from "@/components/course-thumb";
import { Badge, Button, ProgressBar } from "@/components/ui";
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
      <div className="w-24 shrink-0 max-sm:self-start sm:w-36">
        <CourseThumb title={course.title} coverPath={course.coverPath} coverSeed={course.coverSeed} categoryName={course.categoryName} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="line-clamp-2 break-words text-lg">
          <Link href={`/my-learning/${course.slug}`} className="underline-offset-4 hover:underline">
            {course.title}
          </Link>
        </h3>
        {course.status === "archived" && (
          <div>
            <Badge variant="warning">Archived</Badge>
          </div>
        )}
        {completed ? (
          <p className="flex items-center gap-2 text-sm text-success">
            <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-4 shrink-0" />
            Completed {formatDate(course.completedAt!)}
          </p>
        ) : (
          <ProgressBar value={course.doneCount} max={Math.max(course.lessonCount, 1)} label={lessonsLabel(course.doneCount, course.lessonCount)} showLabel className="max-w-md" />
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 max-sm:basis-full">
        {completed && course.certificateId && (
          <Button asChild variant="secondary" size="sm">
            <Link href={`/certificates/${course.certificateId}`}>
              View certificate<span className="sr-only"> for {course.title}</span>
            </Link>
          </Button>
        )}
        <Button asChild variant={completed ? "ghost" : "secondary"} size="sm" className="max-sm:flex-1">
          <Link href={href}>
            {completed ? "Review" : course.doneCount > 0 ? "Resume" : "Start"}
            <span className="sr-only"> {course.title}</span>
          </Link>
        </Button>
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

/** The learner's other courses, unfinished first; `continuing` is already the card above, so it is left out. */
export function MyCourses({ courses, continuing }: { courses: CourseProgress[]; continuing: CourseProgress | null }) {
  const recent = courses.filter((c) => c.courseId !== continuing?.courseId).sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || b.lastTouchedAt.localeCompare(a.lastTouchedAt)).slice(0, DASHBOARD_COURSES);
  if (recent.length === 0) return null;
  return (
    <section aria-labelledby="my-courses-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="my-courses-heading" className="text-2xl">
          My courses
        </h2>
        <Link href="/my-learning" className={linkClass}>
          {`See all ${courses.length} courses`}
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
      {/* Phones: one row that scrolls sideways. Beside the dashboard's side column there is room for two or three. */}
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
