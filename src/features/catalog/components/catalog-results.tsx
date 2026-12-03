import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptySearch } from "@/components/art";
import { Button, EmptyState, Pagination, Skeleton } from "@/components/ui";
import { getCategories, searchCourses } from "../queries";
import { staggerProps } from "@/lib/motion";
import { catalogHref, parseFilters } from "../schemas";
import { ActiveFilters, CatalogFilterForm } from "./catalog-filters";
import { CourseCard, CourseGrid, CourseGridSkeleton } from "./course-card";

/** Filter form, result count and grid for /courses. Reads searchParams and the session, so render inside <Suspense>. */
export async function CatalogResults({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseFilters(await searchParams);
  const [categories, result] = await Promise.all([getCategories(), searchCourses(filters)]);
  if (result.outOfRange) redirect(catalogHref({ ...filters, page: 1 }));

  const filtered = Boolean(filters.q || filters.category || filters.level || filters.length);
  return (
    <>
      <CatalogFilterForm filters={filters} categories={categories} />
      <div className="flex flex-col gap-3">
        <p aria-live="polite" className="text-sm tabular-nums text-muted">
          {result.total.toLocaleString("en")} {result.total === 1 ? "course" : "courses"}
        </p>
        <ActiveFilters filters={filters} categories={categories} />
      </div>
      {result.courses.length === 0 ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptySearch />}
          title="No courses match those filters"
          description={
            filtered
              ? "Try a broader search, or remove a filter to see more."
              : "No courses have been published yet. Check back soon."
          }
          action={
            filtered && (
              <Button asChild variant="secondary">
                <Link href="/courses">Clear filters</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <CourseGrid>
            {result.courses.map((course, i) => (
              <div key={course.id} {...staggerProps(i)}>
                <CourseCard course={course} tilt />
              </div>
            ))}
          </CourseGrid>
          <Pagination page={filters.page} pageCount={result.pageCount} hrefFor={(page) => catalogHref({ ...filters, page })} />
        </>
      )}
    </>
  );
}

export function CatalogResultsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
      <Skeleton className="h-5 w-24" />
      <CourseGridSkeleton />
    </div>
  );
}
