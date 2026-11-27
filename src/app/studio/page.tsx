import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { CourseList, NewCourseButton, STATUS_ORDER, StudioEmpty, type StatusFilter } from "@/features/studio/components/course-list";
import { getMyCourses } from "@/features/studio/queries";

export const metadata: Metadata = { title: "My courses" };

// Reads the session, so loading.tsx wraps it in Suspense.
export default async function StudioPage({ searchParams }: PageProps<"/studio">) {
  const [user, query] = await Promise.all([requireUser("/studio"), searchParams]);
  const courses = await getMyCourses(user.id);
  const raw = Array.isArray(query.status) ? query.status[0] : query.status;
  const filter = STATUS_ORDER.find((s): s is StatusFilter => s === raw) ?? null;

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold text-text">My courses</h1>
          <p className="max-w-prose text-muted">Build, review and publish your courses. Drafts are only visible to you.</p>
        </div>
        {courses.length > 0 && <NewCourseButton />}
      </header>
      {courses.length === 0 ? <StudioEmpty /> : <CourseList courses={courses} filter={filter} />}
    </div>
  );
}
