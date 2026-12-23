import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, CircleCheck } from "lucide-react";
import { CourseThumb } from "@/components/course-thumb";
import { Button, Skeleton } from "@/components/ui";
import { getCodingCourse, getFeaturedCategories, getPopularCourses } from "../queries";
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
                <span className="break-words font-semibold leading-snug text-text">{c.name}</span>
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

const K = ({ children }: { children: string }) => <span className="font-semibold text-accent">{children}</span>;

/** Shows what a coding lesson is like. Renders nothing until a published course has exercises. */
export async function CodingShowcase() {
  const course = await getCodingCourse();
  if (!course) return null;
  return (
    <section aria-labelledby="coding-heading" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2">
      <div className="krx-reveal flex min-w-0 flex-col items-start gap-4">
        <h2 id="coding-heading" className="text-2xl">
          Watch it move, then write it yourself
        </h2>
        <p className="max-w-prose text-muted">
          In {course.title}, narrated animations explain each algorithm step by step. Then you solve {course.exercises} exercises in JavaScript or Python, right in the
          lesson, and see which tests pass. There is nothing to install.
        </p>
        <Button asChild variant="secondary">
          <Link href={`/courses/${course.slug}`}>See the course</Link>
        </Button>
      </div>
      <figure className="krx-reveal flex min-w-0 flex-col gap-3">
        {/* Decorative sample of the exercise screen; the text beside it says the same. */}
        <div aria-hidden="true" className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex items-center gap-2 border-b border-border p-2 text-sm">
            <span className="rounded-control bg-accent-soft px-3 py-1 text-accent">JavaScript</span>
            <span className="px-3 py-1 text-muted">Python</span>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-text">
            <K>function</K> findPair(nums, target) {"{"}
            {"\n  "}
            <K>const</K> seen = <K>new</K> Map();
            {"\n  "}
            <K>for</K> (<K>let</K> i = 0; i &lt; nums.length; i++) {"{"}
            {"\n    "}
            <K>const</K> need = target - nums[i];
            {"\n    "}
            <K>if</K> (seen.has(need)) <K>return</K> [seen.get(need), i];
            {"\n    "}seen.set(nums[i], i);
            {"\n  }\n}"}
          </pre>
          <p className="flex items-center gap-2 border-t border-border p-4 text-sm text-success">
            <CircleCheck strokeWidth={1.5} className="size-5" />
            All 5 tests passed
          </p>
        </div>
        <figcaption className="text-sm text-muted">A solved exercise: find two numbers that add up to a target.</figcaption>
      </figure>
    </section>
  );
}
