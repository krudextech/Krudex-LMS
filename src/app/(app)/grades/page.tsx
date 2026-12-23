import type { Metadata } from "next";
import Link from "next/link";
import { EmptyEnrollments } from "@/components/art";
import { Badge, Button, Card, EmptyState, type BadgeVariant } from "@/components/ui";
import { LearningHeader } from "@/features/my-learning/components/learning-header";
import { getGrades, type GradeRow } from "@/features/my-learning/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Grades" };

const STATE: Record<GradeRow["state"], { label: string; variant: BadgeVariant }> = {
  todo: { label: "Not started", variant: "neutral" },
  passed: { label: "Passed", variant: "success" },
  failed: { label: "Not passed yet", variant: "warning" },
  waiting: { label: "Waiting for a grade", variant: "accent" },
  graded: { label: "Graded", variant: "success" },
};

export default async function GradesPage() {
  const user = await requireUser("/grades");
  const courses = await getGrades(user);
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <LearningHeader title="Grades" description="Your best quiz scores, assignment grades and instructor feedback." />
      {courses.length === 0 ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptyEnrollments />}
          title="No grades yet"
          description="Quizzes and assignments from your courses are listed here once you enroll."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
      ) : (
        courses.map((c) => (
          <Card key={c.slug} as="section" aria-label={c.title} className="flex flex-col gap-4 p-0 sm:p-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-6">
              <h2 className="min-w-0 break-words text-xl">
                <Link href={`/my-learning/${c.slug}`} className="underline-offset-4 hover:underline">
                  {c.title}
                </Link>
              </h2>
              <p className="text-sm text-muted">{c.average === null ? "No scores yet" : `Average ${c.average}%`}</p>
            </div>
            <ul className="divide-y divide-border border-t border-border">
              {c.rows.map((r) => (
                <li key={r.lessonId} className="flex flex-col gap-2 px-4 py-3 sm:px-6">
                  <div className="flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <Link href={`/learn/${c.slug}/${r.lessonId}`} className="break-words text-sm font-medium text-text underline-offset-4 hover:underline">
                        {r.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {r.kind === "quiz" ? "Quiz" : "Assignment"}
                        {r.kind === "quiz" && r.attempts > 0 && `, ${r.attempts} ${r.attempts === 1 ? "attempt" : "attempts"}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {r.late && <Badge variant="warning">Late</Badge>}
                      <Badge variant={STATE[r.state].variant}>{STATE[r.state].label}</Badge>
                      <span className="w-12 text-right text-base font-semibold tabular-nums text-text">{r.score === null ? <span className="sr-only">No score</span> : `${r.score}%`}</span>
                    </div>
                  </div>
                  {r.feedback && (
                    <div className="rounded-control bg-surface-2 p-3 text-sm text-text">
                      <p className="font-medium">Feedback</p>
                      <p className="whitespace-pre-wrap break-words">{r.feedback}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
    </div>
  );
}
