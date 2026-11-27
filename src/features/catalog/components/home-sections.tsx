import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { getFeaturedCategories, getPopularCourses } from "../queries";
import { CategoryIcon } from "./category-icon";
import { CourseCard, CourseGrid, CourseGridSkeleton } from "./course-card";

/** Reads the session through createClient(); render inside <Suspense fallback={<CategoriesSkeleton />}>. */
export async function FeaturedCategories() {
  const categories = await getFeaturedCategories();
  if (categories.length === 0) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <li key={c.slug}>
          <Link
            href={`/courses?category=${c.slug}`}
            className="flex items-center gap-4 rounded-card border border-border bg-surface p-4 transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-surface-2"
          >
            <CategoryIcon glyph={c.glyph} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold text-text">{c.name}</span>
              <span className="text-sm text-muted">
                {c.courseCount} {c.courseCount === 1 ? "course" : "courses"}
              </span>
            </span>
            <ArrowRight strokeWidth={1.5} aria-hidden="true" className="ml-auto size-5 shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CategoriesSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-card" />
      ))}
    </div>
  );
}

export async function PopularCourses() {
  const courses = await getPopularCourses(3);
  if (courses.length === 0) return null;
  return (
    <CourseGrid>
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </CourseGrid>
  );
}

export function PopularSkeleton() {
  return <CourseGridSkeleton count={3} />;
}

export function SeeAllLink() {
  return (
    <Button asChild variant="ghost">
      <Link href="/courses?sort=popular">
        See all courses
        <ArrowRight strokeWidth={1.5} aria-hidden="true" className="size-5" />
      </Link>
    </Button>
  );
}
