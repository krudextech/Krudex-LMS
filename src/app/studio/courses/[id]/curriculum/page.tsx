import type { Metadata } from "next";
import { CurriculumBuilder } from "@/features/studio/components/curriculum-builder";
import { getCurriculum } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Curriculum" };

// Reads the session, so loading.tsx wraps it in Suspense. The layout has already checked the course is yours.
export default async function CurriculumPage({ params }: PageProps<"/studio/courses/[id]/curriculum">) {
  const { id } = await params;
  const modules = await getCurriculum(id);
  const lessons = modules.reduce((n, m) => n + m.lessons.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl">Curriculum</h2>
        <p className="max-w-prose text-sm text-muted">
          {modules.length} {modules.length === 1 ? "module" : "modules"} · {lessons} {lessons === 1 ? "lesson" : "lessons"}. Drag the handle to reorder, or use the Move up and Move down buttons.
          Changes save as you make them.
        </p>
      </header>
      <CurriculumBuilder courseId={id} initial={modules} />
    </div>
  );
}
