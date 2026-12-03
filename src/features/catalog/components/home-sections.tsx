import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { CourseThumb } from "@/components/course-thumb";
import { Button, Skeleton } from "@/components/ui";
import { getFeaturedCategories, getPopularCourses } from "../queries";
import { CategoryIcon } from "./category-icon";
import { CourseCard, CourseGrid, CourseGridSkeleton } from "./course-card";

/** Only the first 8 grid items reveal, each a little later in the scroll than the one before; later ones just appear. */
export function revealProps(i: number) {
  return i < 8
    ? { className: "krx-reveal", style: { "--i": i } as CSSProperties }
    : {};
}

/** Reads the session through createClient(); render inside <Suspense fallback={<CategoriesSkeleton />}>. */
export async function FeaturedCategories() {
  const categories = await getFeaturedCategories();
  if (categories.length === 0) return null;
  return (
    // Phones: the strip scrolls sideways inside the list, never the page.
    <ul className="grid auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-4 overflow-x-auto snap-x snap-mandatory pb-2 sm:grid-flow-row sm:grid-cols-3 sm:overflow-visible lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
      {categories.map((c, i) => (
        <li key={c.slug} {...revealProps(i)}>
          <Link
            href={`/courses?category=${c.slug}`}
            className="flex h-full flex-col krx-lift snap-start overflow-hidden rounded-card border border-border bg-surface hover:border-border-strong hover:bg-surface-2"
          >
            <span className="krx-cover block overflow-hidden">
              <CourseThumb
                title={c.preview.title}
                coverPath={c.preview.coverPath}
                coverSeed={c.preview.coverSeed}
                categoryName={c.name}
                className="rounded-none"
              />
            </span>
            <span className="flex items-center gap-3 p-3">
              <CategoryIcon glyph={c.glyph} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold text-text">{c.name}</span>
                <span className="text-sm text-muted">
                  {c.courseCount} {c.courseCount === 1 ? "course" : "courses"}
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CategoriesSkeleton() {
  return (
    <div aria-busy="true" className="grid auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-4 overflow-hidden pb-2 sm:grid-flow-row sm:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="aspect-video w-full rounded-card" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export async function PopularCourses() {
  const courses = await getPopularCourses(3);
  if (courses.length === 0) return null;
  return (
    <CourseGrid>
      {courses.map((course, i) => (
        // The card lifts with a transform, so the scroll reveal sits on a wrapper.
        <div key={course.id} {...revealProps(i)}>
          <CourseCard course={course} tilt />
        </div>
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
