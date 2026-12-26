import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, CircleCheck, Clock, Eye, Layers, Users } from "lucide-react";
import { CourseThumb } from "@/components/course-thumb";
import { Avatar, Card, CountUp } from "@/components/ui";
import { EnrollPanel, EnrollPanelSkeleton } from "@/features/catalog/components/enroll-panel";
import { Syllabus } from "@/features/catalog/components/syllabus";
import { Rating } from "@/features/community/components/rating";
import { ReviewsSection, ReviewsSkeleton } from "@/features/community/components/reviews-section";
import { courseJsonLd } from "@/features/catalog/course-json-ld";
import { getCourseDetail } from "@/features/catalog/queries";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { formatDuration, topicAndLevel } from "@/lib/format";
import { JsonLd } from "@/lib/json-ld";
import { publicUrl } from "@/lib/storage";

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.subtitle ?? course.summary.slice(0, 160),
    alternates: { canonical: `/courses/${course.slug}` },
    ...(course.status !== "published" && { robots: { index: false } }),
  };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  if (!course) notFound();

  // RLS also lets enrolled learners read an archived course; only its owner and admins may see a non-public one here.
  const isDraftPreview = course.status !== "published";
  if (isDraftPreview) {
    const user = await getCurrentUser();
    if (!user || (user.id !== course.instructor_id && !isAdmin(user))) notFound();
  }

  const instructor = course.instructor;
  const paragraphs = course.summary.split(/\n{2,}/).filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {!isDraftPreview && <JsonLd data={courseJsonLd(course, env.siteUrl)} />}
      {isDraftPreview && (
        <p role="status" className="mb-6 flex items-center gap-2 rounded-card border border-warning bg-warning-soft px-4 py-3 text-sm text-text">
          <Eye strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-warning" />
          Draft preview — not public. Only you can see this page.
        </p>
      )}
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <header className="flex flex-col items-start gap-4">
            <Link href="/courses" className="inline-flex min-h-6 items-center gap-1 text-sm text-muted hover:text-text">
              <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
              All courses
            </Link>
            <h1 className="text-3xl sm:text-5xl">{course.title}</h1>
            {course.subtitle && <p className="max-w-prose text-lg text-muted">{course.subtitle}</p>}
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text">
              <li className="flex items-center gap-2">
                <Layers strokeWidth={1.5} aria-hidden="true" className="size-4 text-muted" />
                {topicAndLevel(course.categories?.name ?? null, course.level)}
              </li>
              <li className="flex items-center gap-2">
                <Clock strokeWidth={1.5} aria-hidden="true" className="size-4 text-muted" />
                <span>
                  <CountUp value={course.lessonCount} /> {course.lessonCount === 1 ? "lesson" : "lessons"}
                  {course.durationSec > 0 && <>, {formatDuration(course.durationSec)}</>}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Users strokeWidth={1.5} aria-hidden="true" className="size-4 text-muted" />
                <span>
                  <CountUp value={course.enrollment_count} /> {course.enrollment_count === 1 ? "learner" : "learners"}
                </span>
              </li>
              {course.rating_count > 0 && (
                <li>
                  <Rating average={course.rating_avg} count={course.rating_count} />
                </li>
              )}
            </ul>
            <p className="text-sm text-muted">
              Taught by <span className="font-medium text-text">{instructor.full_name}</span>
            </p>
          </header>

          {course.outcomes.length > 0 && (
            <section aria-labelledby="outcomes-heading" className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 sm:p-6">
              <h2 id="outcomes-heading" className="text-2xl">
                What you&rsquo;ll learn
              </h2>
              <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                {course.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-3 text-sm">
                    <CircleCheck strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="syllabus-heading" className="flex flex-col gap-3">
            <h2 id="syllabus-heading" className="text-2xl">
              Syllabus
            </h2>
            {course.modules.length > 0 ? (
              <Syllabus modules={course.modules} />
            ) : (
              <p className="text-muted">The syllabus for this course hasn&rsquo;t been published yet.</p>
            )}
          </section>

          <section aria-labelledby="about-heading" className="flex flex-col gap-3">
            <h2 id="about-heading" className="text-2xl">
              About this course
            </h2>
            <div className="flex max-w-[var(--measure)] flex-col gap-4">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="reviews-heading" className="flex flex-col gap-3">
            <h2 id="reviews-heading" className="text-2xl">
              Reviews
            </h2>
            <Suspense fallback={<ReviewsSkeleton />}>
              <ReviewsSection course={course} />
            </Suspense>
          </section>

          <section aria-labelledby="instructor-heading" className="flex flex-col gap-3">
            <h2 id="instructor-heading" className="text-2xl">
              Your instructor
            </h2>
            <Card className="flex flex-col gap-4 sm:flex-row">
              <Avatar name={instructor.full_name} src={instructor.avatar_path ? publicUrl("avatars", instructor.avatar_path) : null} alt="" size="lg" />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-semibold text-text">{instructor.full_name}</p>
                {instructor.bio && <p className="max-w-prose text-sm text-muted">{instructor.bio}</p>}
              </div>
            </Card>
          </section>
        </div>

        {/* Desktop: sticky right column. Mobile: sticks to the bottom of the viewport while the page scrolls, then settles above the footer. */}
        <aside
          aria-label="Enrollment"
          className="z-20 max-lg:sticky max-lg:bottom-0 max-lg:-mx-4 max-lg:border-t max-lg:border-border max-lg:bg-bg max-lg:p-4 lg:sticky lg:top-22 lg:col-start-2 lg:row-start-1 lg:self-start lg:overflow-hidden lg:rounded-card lg:border lg:border-border lg:bg-surface"
        >
          <div className="max-lg:hidden">
            <CourseThumb
              title={course.title}
              coverPath={course.cover_path}
              coverSeed={course.cover_seed}
              categoryName={course.categories?.name}
              className="rounded-none"
            />
          </div>
          <div className="lg:p-6">
            <Suspense fallback={<EnrollPanelSkeleton />}>
              <EnrollPanel course={course} />
            </Suspense>
          </div>
        </aside>
      </div>
    </div>
  );
}
