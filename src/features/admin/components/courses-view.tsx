import { redirect } from "next/navigation";
import { EmptyStudio } from "@/components/art";
import { CourseThumb } from "@/components/course-thumb";
import { EmptyState, Pagination, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { COURSE_TABS, getCourseTabCounts, getModerationCourses, parseCourseParams, type CourseParams, type CourseStatus } from "../queries";
import { CourseActions } from "./course-actions";
import { CourseTabs } from "./course-tabs";

const hrefFor = (tab: CourseStatus, page: number) => {
  const params = new URLSearchParams();
  if (tab !== "in_review") params.set("tab", tab);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/courses?${qs}` : "/admin/courses";
};

const EMPTY: Record<CourseStatus, { title: string; description: string }> = {
  in_review: { title: "No courses waiting for review", description: "When an instructor sends a course for review, it shows up here, oldest first." },
  published: { title: "No published courses", description: "Courses you publish from the review queue appear here." },
  archived: { title: "No archived courses", description: "Archived courses are hidden from the catalog. You can restore them from this tab." },
  draft: { title: "No drafts", description: "Courses instructors are still working on, or that you returned with a note, appear here." },
};

const DATE_LABEL: Record<CourseStatus, string> = { in_review: "Submitted", published: "Updated", archived: "Updated", draft: "Updated" };

async function CourseList({ params }: { params: CourseParams }) {
  const result = await getModerationCourses(params);
  if (result.outOfRange) redirect(hrefFor(params.tab, 1));

  if (result.courses.length === 0) {
    const empty = EMPTY[params.tab];
    return <EmptyState titleAs="h2" illustration={<EmptyStudio />} title={empty.title} description={empty.description} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
        {result.courses.map((c) => (
          <li key={c.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
            <div className="w-full max-w-48 shrink-0 sm:w-40">
              <CourseThumb title={c.title} coverPath={c.coverPath} coverSeed={c.coverSeed} categoryName={c.categoryName} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="break-words text-lg font-semibold text-text">{c.title}</h2>
                <p className="text-sm text-muted">
                  By {c.instructorName} &middot; {c.lessonCount} {c.lessonCount === 1 ? "lesson" : "lessons"} &middot;{" "}
                  {DATE_LABEL[c.status]} <time dateTime={c.updatedAt}>{formatDate(c.updatedAt)}</time>
                </p>
                {c.reviewNote && (c.status === "draft" || c.status === "archived") && (
                  <p className="line-clamp-2 text-sm text-muted">
                    <span className="font-medium text-text">Last note:</span> {c.reviewNote}
                  </p>
                )}
              </div>
              <CourseActions id={c.id} slug={c.slug} title={c.title} status={c.status} />
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={params.page} pageCount={result.pageCount} hrefFor={(page) => hrefFor(params.tab, page)} />
    </div>
  );
}

/** Tabs and the active tab's list. Reads searchParams and the session, so render inside <Suspense>. */
export async function CoursesView({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseCourseParams(await searchParams);
  const counts = await getCourseTabCounts();
  return (
    <CourseTabs active={params.tab} tabs={COURSE_TABS.map((t) => ({ ...t, count: counts[t.value] }))}>
      <CourseList params={params} />
    </CourseTabs>
  );
}

export function CoursesViewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading courses" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-28 w-full" />
      ))}
    </div>
  );
}
