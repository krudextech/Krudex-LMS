import { Skeleton } from "@/components/ui";
import { CourseListSkeleton } from "@/features/studio/components/course-list";

// This file also covers every Studio route without a loading.tsx of its own, so it names no page.
export default function Loading() {
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </header>
      <CourseListSkeleton />
    </div>
  );
}
