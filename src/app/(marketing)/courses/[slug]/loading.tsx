import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-6 w-full max-w-prose" />
          <Skeleton className="h-5 w-72 max-w-full" />
          <Skeleton className="aspect-video w-full rounded-card" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-full max-w-prose" />
            <Skeleton className="h-4 w-full max-w-prose" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-1 lg:self-start lg:rounded-card lg:border lg:border-border lg:p-6">
          <Skeleton className="h-8 w-1/2 max-lg:hidden" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
