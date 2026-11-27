import { CatalogResultsSkeleton } from "@/features/catalog/components/catalog-results";

export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl">Courses</h1>
        <p className="max-w-prose text-muted">Every course is free, taught by someone who does the work, and ends with a certificate you can verify.</p>
      </header>
      <CatalogResultsSkeleton />
    </div>
  );
}
