import Link from "next/link";
import { CourseThumb } from "@/components/course-thumb";
import { Button, Card, ProgressRing } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration, lessonsLabel } from "@/lib/format";
import type { CourseProgress, DashboardData } from "../queries";
import { weeklyGoalView } from "../weekly-goal";
import { GoalShimmer } from "./first-view";

/** formatDuration never says "0 min", which is a real value here. */
const minutesLabel = (minutes: number) => (minutes === 0 ? "0 min" : formatDuration(minutes * 60));

/** The one primary thing on the dashboard: pick up the most recently touched unfinished course. */
export function ContinueCard({ course }: { course: CourseProgress }) {
  const { resumeLesson } = course;
  const percent = course.lessonCount > 0 ? (course.doneCount / course.lessonCount) * 100 : 0;
  return (
    <Card
      as="section"
      aria-labelledby="continue-heading"
      className="grid min-w-0 overflow-hidden p-0 sm:p-0 xl:grid-cols-2"
    >
      {/* Stacked, the spacer makes the cover 16:9. Side by side (xl, where the card is wide enough) the row height sets it. */}
      <div className="relative min-w-0">
        <div aria-hidden="true" className="aspect-video max-sm:aspect-[2/1]" />
        <CourseThumb
          fill
          title={course.title}
          coverPath={course.coverPath}
          coverSeed={course.coverSeed}
          categoryName={course.categoryName}
          className="absolute inset-0"
        />
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-4 sm:p-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="continue-heading" className="text-sm font-medium text-muted">
            Continue where you left off
          </h2>
          {/* The lesson is what the button opens, so it leads; the course is the context. */}
          <p className="line-clamp-2 break-words font-display text-2xl font-medium leading-tight text-text">{resumeLesson?.title ?? course.title}</p>
          {resumeLesson && <p className="line-clamp-2 break-words text-sm text-muted">{course.title}</p>}
        </div>
        <div className="flex w-full min-w-0 items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col items-start gap-3">
            <p className="text-sm text-muted">{lessonsLabel(course.doneCount, course.lessonCount)} complete</p>
            {resumeLesson && (
              <Button asChild>
                <Link href={`/learn/${course.slug}/${resumeLesson.id}`}>Resume lesson</Link>
              </Button>
            )}
          </div>
          <ProgressRing value={percent} label={`${course.title} progress`} size="md" />
        </div>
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

/** Fills to the goal in the accent colour; once the goal is met the whole bar turns success green. */
function GoalBar({ minutes, goalMin, weekStart }: { minutes: number; goalMin: number; weekStart: string }) {
  const { fill, passed } = weeklyGoalView(minutes, goalMin);
  return (
    <div
      role="progressbar"
      aria-label="Weekly goal progress"
      aria-valuemin={0}
      aria-valuemax={goalMin}
      aria-valuenow={Math.min(minutes, goalMin)}
      aria-valuetext={`${minutes} of ${goalMin} minutes`}
      className="relative h-2 overflow-hidden rounded-full bg-surface-2"
    >
      <div className={cn("h-full rounded-full", passed ? "bg-success" : "bg-accent")} style={{ width: `${fill * 100}%` }} />
      <GoalShimmer weekStart={weekStart} passed={passed} />
    </div>
  );
}

export function WeeklyGoal({ weekly }: { weekly: DashboardData["weekly"] }) {
  const { minutes, goalMin, weekStart } = weekly;
  return (
    <Card as="section" aria-labelledby="weekly-heading" className="flex min-w-0 flex-col gap-4">
      <h2 id="weekly-heading" className="text-xl">
        Weekly goal
      </h2>
      {goalMin ? (
        <>
          <GoalBar minutes={minutes} goalMin={goalMin} weekStart={weekStart} />
          <p className="text-sm text-text">{minutesLabel(minutes)} this week · goal {formatDuration(goalMin * 60)}</p>
          <p className="text-sm text-muted">
            {minutes >= goalMin
              ? "Goal reached. Nice work."
              : minutes === 0
                ? "Finish a lesson to get this week started."
                : `${minutesLabel(goalMin - minutes)} more to reach your goal.`}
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
