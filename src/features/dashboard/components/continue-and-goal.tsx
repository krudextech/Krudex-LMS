import Link from "next/link";
import { CourseThumb } from "@/components/course-thumb";
import { Button, Card, ProgressBar, ProgressRing } from "@/components/ui";
import type { CourseProgress, DashboardData } from "../queries";

export function lessonsLabel(done: number, total: number) {
  return `${done} of ${total} ${total === 1 ? "lesson" : "lessons"}`;
}

/** The one primary thing on the dashboard: pick up the most recently touched unfinished course. */
export function ContinueCard({ course }: { course: CourseProgress }) {
  const { resumeLesson } = course;
  const percent = course.lessonCount > 0 ? (course.doneCount / course.lessonCount) * 100 : 0;
  return (
    <Card as="section" aria-labelledby="continue-heading" className="flex min-w-0 flex-col gap-6 sm:flex-row sm:items-center">
      <div className="w-full shrink-0 sm:w-56">
        <CourseThumb title={course.title} coverPath={course.coverPath} coverSeed={course.coverSeed} categoryName={course.categoryName} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
        <div className="flex w-full min-w-0 items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="continue-heading" className="text-sm font-medium text-muted">
              Continue where you left off
            </h2>
            <p className="line-clamp-2 break-words text-xl font-semibold text-text">{course.title}</p>
            {resumeLesson && <p className="line-clamp-2 break-words text-sm text-muted">Next up: {resumeLesson.title}</p>}
          </div>
          <ProgressRing value={percent} label={`${course.title} progress`} size="md" />
        </div>
        <p className="text-sm text-muted">{lessonsLabel(course.doneCount, course.lessonCount)} complete</p>
        {resumeLesson && (
          <Button asChild>
            <Link href={`/learn/${course.slug}/${resumeLesson.id}`}>Resume lesson</Link>
          </Button>
        )}
      </div>
    </Card>
  );
}

/** Shown instead of the continue card when every enrolled course is finished. */
export function AllDoneCard() {
  return (
    <Card as="section" aria-labelledby="continue-heading" className="flex flex-col items-start gap-3">
      <h2 id="continue-heading" className="text-xl">
        You&apos;re all caught up
      </h2>
      <p className="max-w-prose text-sm text-muted">You&apos;ve finished every course you started. Pick your next one and keep going.</p>
      <Button asChild>
        <Link href="/courses">Browse courses</Link>
      </Button>
    </Card>
  );
}

export function WeeklyGoal({ weekly }: { weekly: DashboardData["weekly"] }) {
  const { minutes, goalMin } = weekly;
  return (
    <Card as="section" aria-labelledby="weekly-heading" className="flex min-w-0 flex-col gap-4">
      <h2 id="weekly-heading" className="text-xl">
        Weekly goal
      </h2>
      {goalMin ? (
        <>
          <ProgressBar value={Math.min(minutes, goalMin)} max={goalMin} label="Weekly goal progress" />
          <p className="text-sm text-text">
            {minutes} of {goalMin} minutes this week
          </p>
          <p className="text-sm text-muted">
            {minutes >= goalMin
              ? "Goal reached. Nice work."
              : minutes === 0
                ? "Finish a lesson to get this week started."
                : `${goalMin - minutes} more to reach your goal.`}
          </p>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Set a weekly goal and track the minutes you learn each week.</p>
          <Link href="/onboarding" className="w-fit text-sm font-medium text-accent underline-offset-4 hover:underline">
            Set a weekly goal
          </Link>
        </>
      )}
    </Card>
  );
}
