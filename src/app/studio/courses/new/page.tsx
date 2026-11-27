import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorState, Skeleton } from "@/components/ui";
import { NewCourseForm } from "@/features/studio/components/new-course-form";
import { getCategoryOptions } from "@/features/studio/queries";

export const metadata: Metadata = { title: "New course" };

async function NewCourseFormLoader() {
  const categories = await getCategoryOptions().catch(() => null);
  if (!categories?.length) {
    return <ErrorState titleAs="h1" message="We couldn't load the categories. Refresh the page to try again." />;
  }
  return <NewCourseForm categories={categories} />;
}

export default function NewCoursePage() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold text-text">New course</h1>
        <p className="max-w-prose text-muted">Three quick choices to get started. Next you will add the curriculum; the summary, outcomes and cover live in the course settings.</p>
      </header>
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading the form" className="flex max-w-xl flex-col gap-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        }
      >
        <NewCourseFormLoader />
      </Suspense>
    </div>
  );
}
