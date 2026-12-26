import type { Metadata } from "next";
import { Suspense } from "react";
import { ChartColumn, ClipboardCheck, LayoutDashboard } from "lucide-react";
import { Card } from "@/components/ui";
import { TeachCta, TeachCtaSkeleton } from "@/features/catalog/components/teach-cta";

export const metadata: Metadata = {
  title: "Teach on Krudex",
  description: "Publish a free course to learners who came to finish things. Build it in the Studio, see where people get stuck, and grade assignments in one place.",
  alternates: { canonical: "/teach" },
};

const benefits = [
  {
    icon: LayoutDashboard,
    title: "A Studio built for courses",
    body: "Draft modules and lessons, reorder them by dragging, and mix video, readings, quizzes and assignments. Upload your own videos or link to ones you already host.",
  },
  {
    icon: ChartColumn,
    title: "See where learners get stuck",
    body: "Analytics show enrollments, completion and the lessons people leave, so the next edit goes where it helps most.",
  },
  {
    icon: ClipboardCheck,
    title: "Grading in one queue",
    body: "Assignment submissions arrive in a single queue. Score them, leave feedback, and learners are notified without you chasing anyone.",
  },
];

const steps = [
  { title: "Apply", body: "Tell us what you know and show a sample of your teaching. A person at Krudex reads every application." },
  { title: "Build your course", body: "Once you're approved, the Studio opens. Save drafts as long as you like; nothing is public until you submit it." },
  { title: "Publish after review", body: "We read the course for clarity and accuracy, then publish it to the catalog with your name on it." },
];

export default function TeachPage() {
  return (
    <>
      <section className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-12 lg:py-20">
        <h1 className="max-w-3xl font-display text-4xl leading-tight sm:text-5xl">Teach what you know to people who want to finish.</h1>
        <p className="max-w-prose text-lg text-muted">
          Krudex is free to learn on, which means learners arrive curious rather than committed to a purchase. Your job is to
          give them a clear path. Ours is to handle hosting, progress tracking, certificates and the rest.
        </p>
        <Suspense fallback={<TeachCtaSkeleton />}>
          <TeachCta />
        </Suspense>
      </section>

      <section aria-labelledby="benefits-heading" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <h2 id="benefits-heading" className="text-2xl">
          What instructors get
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Card className="flex h-full flex-col items-start gap-3">
                <Icon strokeWidth={1.5} aria-hidden="true" className="size-6 text-accent" />
                <h3 className="text-lg">{title}</h3>
                <p className="text-sm text-muted">{body}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-heading" className="border-y border-border bg-surface-2">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12">
          <h2 id="steps-heading" className="text-2xl">
            How it works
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

      <section aria-labelledby="ready-heading" className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-16">
        <h2 id="ready-heading" className="text-2xl">
          Ready when you are
        </h2>
        <p className="max-w-prose text-muted">The application takes about five minutes. You can save a draft course the day you&rsquo;re approved.</p>
        <Suspense fallback={<TeachCtaSkeleton />}>
          <TeachCta />
        </Suspense>
      </section>
    </>
  );
}
