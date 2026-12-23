import type { Metadata } from "next";
import Link from "next/link";
import { EmptyEnrollments } from "@/components/art";
import { Button, EmptyState } from "@/components/ui";
import { CourseList } from "@/features/dashboard/components/courses-sections";
import { getDashboardData } from "@/features/dashboard/queries";
import { LearningHeader } from "@/features/my-learning/components/learning-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My learning" };

export default async function MyLearningPage() {
  const user = await requireUser("/my-learning");
  const { courses } = await getDashboardData(user);
  const groups = [
    { id: "active", title: "In progress", courses: courses.filter((c) => !c.completedAt) },
    { id: "done", title: "Completed", courses: courses.filter((c) => c.completedAt) },
  ].filter((g) => g.courses.length > 0);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <LearningHeader title="My learning" description="Every course you're enrolled in." />
      {groups.length === 0 && (
        <EmptyState
          titleAs="h2"
          illustration={<EmptyEnrollments />}
          title="You haven't enrolled in a course yet"
          description="Every course on Krudex is free. The ones you enroll in show up here."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
      )}
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`${g.id}-heading`} className="flex flex-col gap-4">
          <h2 id={`${g.id}-heading`} className="text-2xl">
            {g.title}
          </h2>
          <CourseList courses={g.courses} />
        </section>
      ))}
    </div>
  );
}
