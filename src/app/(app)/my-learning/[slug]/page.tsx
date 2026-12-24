import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronDown, Megaphone } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { Button, Card, ProgressBar } from "@/components/ui";
import { getDashboardData } from "@/features/dashboard/queries";
import { LeaveCourseButton } from "@/features/my-learning/components/toggle-buttons";
import { CourseOutline } from "@/features/my-learning/components/course-outline";
import { getAnnouncements, getOutline } from "@/features/my-learning/queries";
import { PlanList } from "@/features/planner/components/plan-list";
import { TargetDateForm } from "@/features/planner/components/planner-forms";
import { getPlan } from "@/features/planner/queries";
import { requireUser } from "@/lib/auth";
import { formatDate, lessonsLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Course overview" };

/** The learner's home for one course: progress, lessons, announcements, dates, and leaving. */
export default async function CourseHomePage({ params }: PageProps<"/my-learning/[slug]">) {
  const { slug } = await params;
  const user = await requireUser(`/my-learning/${slug}`);
  const [{ courses }, plan] = await Promise.all([getDashboardData(user), getPlan(user)]);
  const course = courses.find((c) => c.slug === slug);
  if (!course) notFound();
  const [announcements, outline] = await Promise.all([getAnnouncements(course.courseId), getOutline(user, course.courseId)]);
  const pace = plan.courses.find((c) => c.courseId === course.courseId);
  const due = plan.items.filter((i) => i.kind === "assignment" && i.href.startsWith(`/learn/${slug}/`));
  const finished = Boolean(course.completedAt);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <header className="flex flex-col gap-4">
        <Link href="/my-learning" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
          My learning
        </Link>
        <h1 className="break-words text-3xl">{course.title}</h1>
        <ProgressBar value={course.doneCount} max={Math.max(course.lessonCount, 1)} label={lessonsLabel(course.doneCount, course.lessonCount)} showLabel className="max-w-xl" />
        <div className="flex flex-wrap gap-3">
          {course.resumeLesson && (
            <Button asChild>
              <Link href={`/learn/${slug}/${course.resumeLesson.id}`}>{finished ? "Review course" : course.doneCount ? "Resume lesson" : "Start first lesson"}</Link>
            </Button>
          )}
          {course.certificateId ? (
            <Button asChild variant="secondary">
              <Link href={`/certificates/${course.certificateId}`}>View certificate</Link>
            </Button>
          ) : null}
          <Button asChild variant="secondary">
            <Link href={`/courses/${slug}`}>{finished ? "Rate this course" : "Course page"}</Link>
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-2">
          {/* Collapsed to their titles, so news comes first without pushing the lessons down the page. */}
          {announcements.length > 0 && (
            <section aria-labelledby="announcements-heading" className="flex min-w-0 flex-col gap-3">
              <h2 id="announcements-heading" className="text-xl">
                Announcements
              </h2>
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {announcements.map((a) => (
                  <li key={a.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                        <Megaphone strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-accent" />
                        <h3 className="min-w-0 flex-1 break-words text-base">{a.title}</h3>
                        <span className="shrink-0 text-sm text-muted max-sm:hidden">{formatDate(a.created_at)}</span>
                        <ChevronDown strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted transition-transform duration-[var(--duration-fast)] group-open:rotate-180" />
                      </summary>
                      <div className="px-4 pb-4 sm:pl-12">
                        <Markdown>{a.body}</Markdown>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="lessons-heading" className="flex min-w-0 flex-col gap-3">
            <h2 id="lessons-heading" className="text-xl">
              Lessons
            </h2>
            <CourseOutline slug={slug} modules={outline} nextLessonId={finished ? null : (course.resumeLesson?.id ?? null)} />
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {!finished && (
            <Card as="section" aria-labelledby="target-heading" className="flex flex-col gap-4">
              <h2 id="target-heading" className="text-xl">
                Finish date
              </h2>
              <TargetDateForm courseId={course.courseId} targetDate={pace?.targetDate ?? null} today={plan.today} />
              {pace?.targetDate && (
                <p className="text-sm text-muted">
                  {pace.perDay === null
                    ? "That date has passed, or you have no study day left before it. Pick a new one."
                    : `That's ${pace.perDay} ${pace.perDay === 1 ? "lesson" : "lessons"} per study day.`}{" "}
                  <Link href="/calendar" className="font-medium text-accent underline-offset-4 hover:underline">
                    Change study days
                  </Link>
                </p>
              )}
            </Card>
          )}
          {due.length > 0 && (
            <Card as="section" aria-labelledby="due-heading" className="flex flex-col gap-4">
              <h2 id="due-heading" className="text-xl">
                Assignments
              </h2>
              <PlanList items={due} today={plan.today} />
            </Card>
          )}
          {!finished && <LeaveCourseButton courseId={course.courseId} title={course.title} />}
        </div>
      </div>
    </div>
  );
}
