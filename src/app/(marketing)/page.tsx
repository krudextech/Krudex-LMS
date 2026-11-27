import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { HeroStudy } from "@/components/art";
import { Button, Field, Input } from "@/components/ui";
import {
  CategoriesSkeleton,
  FeaturedCategories,
  PopularCourses,
  PopularSkeleton,
  SeeAllLink,
} from "@/features/catalog/components/home-sections";

export const metadata: Metadata = {
  title: { absolute: "Krudex — free courses with certificates you can verify" },
};

const steps = [
  { title: "Pick a course", body: "Browse by topic, level and length. Every syllabus is open before you sign up, and some lessons are free to watch." },
  { title: "Learn at your pace", body: "Video, short readings, quizzes and assignments. Krudex remembers where you stopped, on any device." },
  { title: "Earn a certificate", body: "Finish every lesson and you get a certificate with a code that anyone can check on Krudex." },
];

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2 lg:py-20">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1 className="font-display text-4xl sm:text-5xl">Learn something useful, for free.</h1>
          <p className="max-w-prose text-lg text-muted">
            Courses in data, design, code, product and writing, taught by people who do the work. No fees, and a certificate anyone can verify.
          </p>
          <form action="/courses" method="get" role="search" className="flex w-full max-w-md items-end gap-2">
            <Field label="Search courses" className="min-w-0 flex-1">
              <Input type="search" name="q" maxLength={100} placeholder="SQL, accessibility, TypeScript" />
            </Field>
            <Button type="submit" variant="secondary">
              <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
              <span className="max-sm:sr-only">Search</span>
            </Button>
          </form>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/signup">Start learning free</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/courses">Browse courses</Link>
            </Button>
          </div>
        </div>
        <HeroStudy className="mx-auto w-full max-w-lg" />
      </section>

      <section aria-labelledby="categories-heading" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <h2 id="categories-heading" className="text-2xl">
          Start with a topic
        </h2>
        <Suspense fallback={<CategoriesSkeleton />}>
          <FeaturedCategories />
        </Suspense>
      </section>

      <section aria-labelledby="popular-heading" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="popular-heading" className="text-2xl">
            Popular right now
          </h2>
          <SeeAllLink />
        </div>
        <Suspense fallback={<PopularSkeleton />}>
          <PopularCourses />
        </Suspense>
      </section>

      <section aria-labelledby="how-heading" className="border-y border-border bg-surface-2">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12">
          <h2 id="how-heading" className="text-2xl">
            How Krudex works
          </h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                <span aria-hidden="true" className="font-display text-3xl text-accent">
                  {i + 1}
                </span>
                <h3 className="text-lg">{step.title}</h3>
                <p className="max-w-prose text-sm text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="teach-heading" className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-16">
        <h2 id="teach-heading" className="text-2xl">
          Know something worth teaching?
        </h2>
        <p className="max-w-prose text-muted">
          Build a course in the Studio, see where learners get stuck, and grade assignments in one place. Krudex reviews every course before it goes live.
        </p>
        <Button asChild variant="secondary">
          <Link href="/teach">Teach on Krudex</Link>
        </Button>
      </section>
    </>
  );
}
