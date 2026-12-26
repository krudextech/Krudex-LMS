import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogResults, CatalogResultsSkeleton } from "@/features/catalog/components/catalog-results";

export const metadata: Metadata = {
  title: "Courses",
  description: "Free courses in data, design, code, product and writing from working practitioners. Enroll in one click.",
  // Searches and filters are views of the same list.
  alternates: { canonical: "/courses" },
};

export default function CoursesPage({ searchParams }: PageProps<"/courses">) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl">Courses</h1>
        <p className="max-w-prose text-muted">Every course is free, taught by someone who does the work, and ends with a certificate you can verify.</p>
      </header>
      <Suspense fallback={<CatalogResultsSkeleton />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
