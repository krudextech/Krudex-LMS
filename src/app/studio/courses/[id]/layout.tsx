import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, ExternalLink } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { CourseTabs } from "@/features/studio/components/course-tabs";
import { StatusBadge } from "@/features/studio/components/status-badge";
import { getStudioCourse } from "@/features/studio/queries";

export default function CourseLayout({ children, params }: LayoutProps<"/studio/courses/[id]">) {
  return (
    <Suspense fallback={<CourseFrameSkeleton />}>
      <CourseFrame params={params}>{children}</CourseFrame>
    </Suspense>
  );
}

async function CourseFrame({ params, children }: { params: Promise<{ id: string }>; children: ReactNode }) {
  const { id } = await params;
  const course = await getStudioCourse(id);
  if (!course) notFound();

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-4">
        <Link href="/studio" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
          My courses
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col items-start gap-2">
            <StatusBadge status={course.status} />
            <h1 className="line-clamp-2 font-display text-3xl font-semibold text-text" title={course.title}>
              {course.title}
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href={`/learn/${course.slug}`}>
                <Eye strokeWidth={1.5} aria-hidden="true" className="size-5" />
                Preview as learner
              </Link>
            </Button>
            {course.status === "published" && (
              <Button asChild variant="secondary">
                <Link href={`/courses/${course.slug}`}>
                  <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-5" />
                  View public page
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <CourseTabs courseId={course.id} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function CourseFrameSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading course" className="flex max-w-5xl flex-col gap-6">
      <Skeleton className="h-5 w-24" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-9 w-2/3" />
      </div>
      <Skeleton className="h-11 w-full max-w-md" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
