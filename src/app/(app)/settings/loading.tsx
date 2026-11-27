import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading settings" className="flex max-w-2xl flex-col gap-6">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
