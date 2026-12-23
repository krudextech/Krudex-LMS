import type { Metadata } from "next";
import Link from "next/link";
import { EmptySearch } from "@/components/art";
import { Button, Card, EmptyState } from "@/components/ui";
import { CourseCard, CourseGrid } from "@/features/catalog/components/course-card";
import { LESSON_KIND } from "@/features/learning/components/lesson-kind";
import { LearningHeader } from "@/features/my-learning/components/learning-header";
import { getSaved } from "@/features/my-learning/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const user = await requireUser("/saved");
  const { courses, lessons } = await getSaved(user);
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <LearningHeader title="Saved" description="Lessons you bookmarked and courses you kept for later." />
      {courses.length + lessons.length === 0 && (
        <EmptyState
          titleAs="h2"
          illustration={<EmptySearch />}
          title="Nothing saved yet"
          description="Use Save for later on a course page, or the bookmark button in a lesson."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
      )}
      {lessons.length > 0 && (
        <section aria-labelledby="lessons-heading" className="flex flex-col gap-4">
          <h2 id="lessons-heading" className="text-2xl">
            Lessons
          </h2>
          <Card className="p-0 sm:p-0">
            <ul className="divide-y divide-border">
              {lessons.map((l) => {
                const { Icon, label } = LESSON_KIND[l.kind];
                return (
                  <li key={l.id}>
                    <Link href={l.href} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                      <Icon strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-medium text-text">{l.title}</span>
                        <span className="block text-xs text-muted">
                          {label}, {l.courseTitle}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      )}
      {courses.length > 0 && (
        <section aria-labelledby="courses-heading" className="flex flex-col gap-4">
          <h2 id="courses-heading" className="text-2xl">
            Courses
          </h2>
          <CourseGrid>
            {courses.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </CourseGrid>
        </section>
      )}
    </div>
  );
}
