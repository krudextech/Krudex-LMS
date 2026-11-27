import { Skeleton } from "@/components/ui";

/** Loading shape of the player: top bar, curriculum rail, lesson, notes pane. Matches the real grid so nothing jumps. */
export function PlayerSkeleton() {
  return (
    <div aria-busy="true" className="flex h-dvh flex-col bg-bg">
      <span role="status" className="sr-only">
        Loading lesson
      </span>
      <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3">
        <Skeleton className="h-8 w-8 lg:hidden" />
        <Skeleton className="h-5 w-40 flex-1 sm:max-w-xs sm:flex-none" />
        <Skeleton className="ml-auto hidden h-8 w-44 md:block" />
        <Skeleton className="h-8 w-8 lg:w-24" />
        <Skeleton className="h-8 w-8 lg:w-20" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)_20rem]">
        <div className="hidden flex-col gap-4 border-r border-border p-4 lg:flex">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-10">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="aspect-video w-full" />
          <Skeleton className="h-5 w-full max-w-prose" />
          <Skeleton className="h-5 w-2/3 max-w-prose" />
        </div>
        <div className="hidden flex-col gap-4 border-l border-border p-4 lg:flex">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
