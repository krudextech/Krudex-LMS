import type { Metadata } from "next";
import { Suspense } from "react";
import { CoursesView, CoursesViewSkeleton } from "@/features/admin/components/courses-view";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";

export const metadata: Metadata = { title: "Course reviews" };

export default function AdminCoursesPage({ searchParams }: PageProps<"/admin/courses">) {
  return (
    <PageFrame>
      <PageHeader title="Course reviews" description="Publish courses that are ready, or send them back with a note on what to change." />
      <Suspense fallback={<CoursesViewSkeleton />}>
        <CoursesView searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}
