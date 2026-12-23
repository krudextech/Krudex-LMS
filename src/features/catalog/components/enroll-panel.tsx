import Link from "next/link";
import { Award } from "lucide-react";
import { SaveCourseButton } from "@/features/my-learning/components/toggle-buttons";
import { isSaved } from "@/features/my-learning/queries";
import { Button, ProgressBar, Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { formatDuration } from "@/lib/format";
import { getEnrollmentProgress, type CourseDetail } from "../queries";
import { EnrollButton } from "./enroll-button";

/** The viewer-dependent part of the course page. Reads the session, so render inside <Suspense fallback={<EnrollPanelSkeleton />}>. */
export async function EnrollPanel({ course }: { course: CourseDetail }) {
  const user = await getCurrentUser();
  const progress = user ? await getEnrollmentProgress(course.id, user.id) : null;

  let action: React.ReactNode;
  let note: React.ReactNode = null;
  if (progress?.enrolled) {
    const percent = course.lessonCount > 0 ? Math.round((progress.completedLessons / course.lessonCount) * 100) : 0;
    action = (
      <>
        <ProgressBar value={percent} label="Your progress" showLabel />
        <Button asChild className="w-full">
          <Link href={`/learn/${course.slug}`}>Continue learning</Link>
        </Button>
        <Button asChild variant="secondary" className="w-full max-lg:hidden">
          <Link href={`/my-learning/${course.slug}`}>Dates and announcements</Link>
        </Button>
      </>
    );
  } else if (course.status !== "published") {
    action = <Button disabled className="w-full">Enroll — it&rsquo;s free</Button>;
    note = "Learners can enroll once this course is published.";
  } else if (!user) {
    action = (
      <Button asChild className="w-full">
        <Link href={`/login?next=${encodeURIComponent(`/courses/${course.slug}`)}`}>Enroll — it&rsquo;s free</Link>
      </Button>
    );
    note = "You'll be asked to log in or sign up first.";
  } else if (user.suspended) {
    action = <Button disabled className="w-full">Enroll — it&rsquo;s free</Button>;
    note = "Your account is suspended, so you can't enroll in new courses. Contact the Krudex team if you think this is a mistake.";
  } else {
    action = (
      <div className="flex gap-2 lg:flex-col">
        <div className="flex-1">
          <EnrollButton courseId={course.id} slug={course.slug} />
        </div>
        <div className="flex-1">
          <SaveCourseButton courseId={course.id} saved={await isSaved(user, course.id)} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 max-lg:hidden">
        <p className="font-display text-2xl font-semibold text-text">Free to learn</p>
        <p className="flex items-start gap-2 text-sm text-muted">
          <Award strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
            {course.durationSec > 0 && <>, {formatDuration(course.durationSec)}</>}, and a verifiable certificate when you finish.
          </span>
        </p>
      </div>
      {action}
      {note && <p className="text-sm text-muted">{note}</p>}
    </div>
  );
}

export function EnrollPanelSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-8 w-1/2 max-lg:hidden" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
