import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Decorative placeholder; mark the surrounding region `aria-busy` while it is shown. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      // The duration tokens have no pulse value, so reduced motion is handled with the media variant.
      className={cn("animate-pulse rounded-control bg-surface-2 motion-reduce:animate-none", className)}
      {...props}
    />
  );
}
