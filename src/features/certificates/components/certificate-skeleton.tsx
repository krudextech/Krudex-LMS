import { Skeleton } from "@/components/ui";

export function CertificatesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading certificates" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    </div>
  );
}

export function CertificateSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading certificate" className="flex flex-col gap-6">
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="aspect-[1123/794] w-full" />
    </div>
  );
}
