import { CoursesViewSkeleton } from "@/features/admin/components/courses-view";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";

export default function Loading() {
  return (
    <PageFrame>
      <PageHeader title="Course reviews" description="Publish courses that are ready, or send them back with a note on what to change." />
      <CoursesViewSkeleton />
    </PageFrame>
  );
}
