import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { CSSProperties } from "react";
import { Search } from "lucide-react";
import { EmptyCertificates, HeroMark, HeroStudy, OnboardingInterests } from "@/components/art";
import { Tagline } from "@/components/shell/wordmark";
import { Button, Field, Input } from "@/components/ui";
import {
  CategoriesSkeleton,
  CodingShowcase,
  FeaturedCategories,
  PopularCourses,
  PopularSkeleton,
  SeeAllLink,
  revealProps,
} from "@/features/catalog/components/home-sections";
import { CertificateFace } from "@/features/certificates/components/certificate-face";

export const metadata: Metadata = {
  title: { absolute: "Krudex — free courses with certificates you can verify" },
};

const steps = [
  { Art: OnboardingInterests, title: "Pick a course", body: "Browse by topic, level and length. Every syllabus is open before you sign up, and some lessons are free to watch." },
  { Art: HeroStudy, title: "Learn at your pace", body: "Video, short readings, quizzes, coding exercises and assignments. Krudex remembers where you stopped, on any device." },
  { Art: EmptyCertificates, title: "Earn a certificate", body: "Finish every lesson and you get a certificate with a code that anyone can check on Krudex." },
];

// A fictional learner; the instructor is the seeded instructor of this course (scripts/seed-data.ts).
const SAMPLE_CERTIFICATE = {
  code: "4F2A9C1E07",
  issuedAt: "2026-10-14T00:00:00Z",
  courseTitle: "SQL for Product Analysts",
  coverSeed: 1234,
  instructorName: "Priya Raman",
};

const stagger = (n: number) => ({ "--krx-delay": `calc(var(--stagger) * ${n})` }) as CSSProperties;

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2 lg:py-20">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1 className="krx-fade-up font-display text-display leading-tight">Learn something useful, for free.</h1>
          <p className="krx-fade-up max-w-prose text-lg text-muted" style={stagger(1)}>
            Courses in code, data, design, product and writing, taught by people who do the work. No fees, and a certificate anyone can verify.
          </p>
          <form action="/courses" method="get" role="search" style={stagger(2)} className="krx-fade-up flex w-full max-w-md items-end gap-2">
            <Field label="Search courses" className="min-w-0 flex-1">
              <Input type="search" name="q" maxLength={100} placeholder="Algorithms, SQL, accessibility" />
            </Field>
            <Button type="submit" variant="secondary">
              <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
              <span className="max-sm:sr-only">Search</span>
            </Button>
          </form>
          <div className="krx-fade-up flex flex-wrap gap-3" style={stagger(3)}>
            <Button asChild size="lg">
              <Link href="/signup">Start learning free</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/courses">Browse courses</Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-col items-center gap-6">
          <HeroMark className="aspect-[4/3] w-full max-w-xs lg:max-w-xl" />
          <Tagline className="krx-hero-tagline" />
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <h2 id="categories-heading" className="krx-reveal text-2xl">
          Start with a topic
        </h2>
        <Suspense fallback={<CategoriesSkeleton />}>
          <FeaturedCategories />
        </Suspense>
      </section>

      <section aria-labelledby="popular-heading" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <div className="krx-reveal flex flex-wrap items-end justify-between gap-3">
          <h2 id="popular-heading" className="text-2xl">
            Popular right now
          </h2>
          <SeeAllLink />
        </div>
        <Suspense fallback={<PopularSkeleton />}>
          <PopularCourses />
        </Suspense>
      </section>

      {/* No fallback: the section is optional, and below the fold. */}
      <Suspense>
        <CodingShowcase />
      </Suspense>

      <section aria-labelledby="how-heading" className="border-y border-border bg-surface-2">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12">
          <h2 id="how-heading" className="krx-reveal text-2xl">
            How Krudex works
          </h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} {...revealProps(i)}>
                <div className="flex flex-col gap-2">
                  {/* The drawings differ in height; bottom-aligning them keeps the numbers on one line. */}
                  <div className="flex h-30 items-end">
                    <step.Art className="h-auto w-40 text-text" />
                  </div>
                  <span aria-hidden="true" className="font-display text-3xl text-accent">
                    {i + 1}
                  </span>
                  <h3 className="text-lg">{step.title}</h3>
                  <p className="max-w-prose text-sm text-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* The face's lg type needs at least 48rem of width to stay inside its frame, so copy sits beside it only from xl.
          overflow-x-clip: mid-tilt, the perspective widens the certificate's near edge past the viewport. */}
      <section aria-labelledby="showcase-heading" className="mx-auto grid max-w-6xl items-center gap-10 overflow-x-clip px-4 py-16 xl:grid-cols-[1fr_48rem]">
        <div className="krx-reveal flex flex-col items-start gap-4">
          <h2 id="showcase-heading" className="text-2xl">
            Certificates anyone can check
          </h2>
          <p className="max-w-prose text-muted">
            Every certificate carries a code and a QR link to its page on Krudex, so an employer can confirm it in seconds without contacting anyone.
          </p>
          <Button asChild variant="secondary">
            <Link href="/verify">Check a certificate</Link>
          </Button>
        </div>
        <figure className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-3">
          {/* Decorative sample: hidden from assistive tech, and its title is a <p> so the page keeps one h1. */}
          <div aria-hidden="true" inert className="krx-tilt-in">
            <CertificateFace cert={SAMPLE_CERTIFICATE} learnerName="Rosa Lindqvist" titleAs="p" />
          </div>
          <figcaption className="text-sm text-muted">Sample certificate for a fictional learner.</figcaption>
        </figure>
      </section>

      <section aria-labelledby="teach-heading" className="krx-reveal mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-16">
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

      <section
        aria-labelledby="cta-heading"
        className="krx-reveal border-t border-border bg-[radial-gradient(60%_80%_at_50%_0%,var(--accent-soft),transparent)]"
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-20 text-center">
          <h2 id="cta-heading" className="font-display text-3xl">
            Your next skill starts with one lesson
          </h2>
          <Button asChild size="lg">
            <Link href="/signup">Create your free account</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
