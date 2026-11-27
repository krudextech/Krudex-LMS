import { Skeleton } from "@/components/ui";

export function AuthSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-full" />
      {Array.from({ length: fields }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
