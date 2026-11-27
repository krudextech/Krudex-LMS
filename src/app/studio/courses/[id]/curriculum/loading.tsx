import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading curriculum" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="rounded-card border border-border bg-surface">
          <div className="flex items-center gap-3 border-b border-border p-4">
            <Skeleton className="size-8" />
            <Skeleton className="h-6 w-56 max-w-full" />
          </div>
          <div className="flex flex-col gap-4 p-4">
            {Array.from({ length: 3 }, (_, j) => (
              <div key={j} className="flex items-center gap-3">
                <Skeleton className="size-8" />
                <Skeleton className="h-5 w-3/5" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
