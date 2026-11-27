import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/ui";
import { reviewChecklist } from "@/features/studio/actions";
import { CoverPanel } from "@/features/studio/components/cover-panel";
import { DeleteDraft, ReviewPanel } from "@/features/studio/components/review-panel";
import { SettingsForm } from "@/features/studio/components/settings-form";
import { getCategoryOptions, getStudioCourse } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Course settings" };

// Reads the session, so loading.tsx wraps it in Suspense.
export default async function SettingsPage({ params }: PageProps<"/studio/courses/[id]/settings">) {
  const { id } = await params;
  const [course, categories, problems] = await Promise.all([getStudioCourse(id), getCategoryOptions().catch(() => null), reviewChecklist(id)]);
  if (!course) notFound();
  if (!categories) return <ErrorState titleAs="h2" message="We couldn't load the categories. Refresh the page to try again." />;

  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="details" className="flex flex-col gap-6">
        <h2 id="details" className="text-2xl">Course details</h2>
        <SettingsForm course={course} categories={categories} />
      </section>
      <section aria-labelledby="cover" className="flex flex-col gap-4 border-t border-border pt-8">
        <h2 id="cover" className="text-2xl">Cover</h2>
        <CoverPanel
          courseId={course.id}
          title={course.title}
          coverPath={course.cover_path}
          coverSeed={course.cover_seed}
          categoryName={course.category_name}
        />
      </section>
      <section aria-labelledby="review" className="flex flex-col gap-4 border-t border-border pt-8">
        <h2 id="review" className="text-2xl">Review and publishing</h2>
        <ReviewPanel courseId={course.id} status={course.status} reviewNote={course.review_note} problems={problems} />
      </section>
      {course.status === "draft" && (
        <section aria-labelledby="danger" className="flex flex-col gap-4 border-t border-border pt-8">
          <h2 id="danger" className="text-2xl">Delete draft</h2>
          <DeleteDraft courseId={course.id} title={course.title} />
        </section>
      )}
    </div>
  );
}
