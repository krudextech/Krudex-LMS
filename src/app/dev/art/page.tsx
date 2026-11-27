import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ComponentType, ReactNode } from "react";
import {
  BadgeCourseComplete,
  BadgeFirstLesson,
  BadgePerfectQuiz,
  BadgeStreak7,
  CertificateBorder,
  CourseCover,
  EmptyCertificates,
  EmptyEnrollments,
  EmptyGrading,
  EmptyNotifications,
  EmptySearch,
  EmptyStudio,
  HeroStudy,
  NoAccessArt,
  NotFoundArt,
  OnboardingFirstCourse,
  OnboardingGoal,
  OnboardingInterests,
  ServerErrorArt,
  type ArtProps,
  type BadgeProps,
} from "@/components/art";
import { ThemeToggle } from "./theme-toggle";

export const metadata: Metadata = { title: "Art gallery", robots: { index: false } };

type Entry = { name: string; Art: ComponentType<ArtProps> };

const EMPTY_STATES: readonly Entry[] = [
  { name: "EmptyEnrollments", Art: EmptyEnrollments },
  { name: "EmptySearch", Art: EmptySearch },
  { name: "EmptyStudio", Art: EmptyStudio },
  { name: "EmptyGrading", Art: EmptyGrading },
  { name: "EmptyNotifications", Art: EmptyNotifications },
  { name: "EmptyCertificates", Art: EmptyCertificates },
];

const ONBOARDING: readonly Entry[] = [
  { name: "OnboardingInterests", Art: OnboardingInterests },
  { name: "OnboardingGoal", Art: OnboardingGoal },
  { name: "OnboardingFirstCourse", Art: OnboardingFirstCourse },
];

const ERRORS: readonly Entry[] = [
  { name: "NotFoundArt", Art: NotFoundArt },
  { name: "ServerErrorArt", Art: ServerErrorArt },
  { name: "NoAccessArt", Art: NoAccessArt },
];

const BADGES: readonly { name: string; Badge: ComponentType<BadgeProps> }[] = [
  { name: "BadgeFirstLesson", Badge: BadgeFirstLesson },
  { name: "BadgeStreak7", Badge: BadgeStreak7 },
  { name: "BadgePerfectQuiz", Badge: BadgePerfectQuiz },
  { name: "BadgeCourseComplete", Badge: BadgeCourseComplete },
];

const COVERS = [
  { seed: 12, title: "SQL for Product Analysts", categoryName: "Data" },
  { seed: 7, title: "Accessible Interface Design", categoryName: "Design" },
  { seed: 4, title: "TypeScript from the Ground Up", categoryName: "Web development" },
  { seed: 6, title: "Writing Clear Technical Docs", categoryName: "Writing" },
  { seed: 1, title: "Pricing and Packaging for SaaS Products", categoryName: "Product" },
  {
    seed: 9,
    title: "Designing, Building and Scaling Accessible Multi-Tenant Learning Platforms for Distributed Global Engineering Teams",
  },
] as const;

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl">{heading}</h2>
      {children}
    </section>
  );
}

function Cell({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="rounded-card border border-border bg-surface p-4">
      {children}
      <figcaption className="mt-3 break-all font-mono text-xs text-muted">{name}</figcaption>
    </figure>
  );
}

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

export default function ArtGalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto w-full max-w-6xl space-y-12 bg-bg px-4 py-8 text-text">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl">Art gallery</h1>
          <p className="mt-1 text-sm text-muted">Every bespoke illustration, in both themes. Development only.</p>
        </div>
        <ThemeToggle />
      </header>

      <Section heading="Hero">
        <Cell name="HeroStudy">
          <HeroStudy className="mx-auto h-auto w-full max-w-xl" />
        </Cell>
      </Section>

      <Section heading="Empty states">
        <div className={GRID}>
          {EMPTY_STATES.map(({ name, Art }) => (
            <Cell key={name} name={name}>
              <Art className="mx-auto h-auto w-full max-w-xs" />
            </Cell>
          ))}
        </div>
      </Section>

      <Section heading="Onboarding">
        <div className={GRID}>
          {ONBOARDING.map(({ name, Art }) => (
            <Cell key={name} name={name}>
              <Art className="mx-auto h-auto w-full max-w-xs" />
            </Cell>
          ))}
        </div>
      </Section>

      <Section heading="Errors">
        <div className={GRID}>
          {ERRORS.map(({ name, Art }) => (
            <Cell key={name} name={name}>
              <Art className="mx-auto h-auto w-full max-w-xs" />
            </Cell>
          ))}
        </div>
      </Section>

      <Section heading="Badges">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {BADGES.map(({ name, Badge }) => (
            <Cell key={name} name={name}>
              <div className="flex items-center justify-around gap-2">
                <Badge earned className="size-24" title={`${name}, earned`} />
                <Badge earned={false} className="size-24" title={`${name}, locked`} />
              </div>
            </Cell>
          ))}
        </div>
      </Section>

      <Section heading="Course covers">
        <div className={GRID}>
          {COVERS.map((cover) => (
            <Cell key={cover.seed} name={`CourseCover seed=${cover.seed}`}>
              <CourseCover {...cover} className="h-auto w-full rounded-control" />
            </Cell>
          ))}
        </div>
        <Cell name='CourseCover variant="share" seed=4'>
          <CourseCover
            seed={4}
            variant="share"
            title="TypeScript from the Ground Up"
            categoryName="Web development"
            className="mx-auto h-auto w-full max-w-3xl rounded-control"
          />
        </Cell>
      </Section>

      <Section heading="Certificate border">
        <Cell name="CertificateBorder seed=12">
          <CertificateBorder seed={12} className="mx-auto h-auto w-full max-w-4xl" />
        </Cell>
      </Section>
    </main>
  );
}
