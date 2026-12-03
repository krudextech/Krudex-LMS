import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Decorative placeholder; mark the surrounding region `aria-busy` while it is shown. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("krx-shimmer relative overflow-hidden rounded-control bg-surface-2", className)}
      {...props}
    />
  );
}
