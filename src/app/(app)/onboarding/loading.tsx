import { Skeleton } from "@/components/ui";

export default function OnboardingLoading() {
  return (
    <div aria-busy="true" className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-full max-w-prose" />
      </div>
      <Skeleton className="h-6 w-72" />
      <div className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 md:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-6 w-80" />
      <div className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-card" />
        ))}
      </div>
    </div>
  );
}
