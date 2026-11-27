import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: "div" | "article" | "section";
};

/** Depth comes from the 1px border, never a shadow. */
export function Card({ as: Component = "div", className, ...props }: CardProps) {
  return <Component className={cn("rounded-card border border-border bg-surface p-4 sm:p-6", className)} {...props} />;
}
