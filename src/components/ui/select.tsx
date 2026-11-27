import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { controlClasses } from "./input";

/** Native <select> so the OS picker is used on phones; styled to match Input. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative w-full">
      <select className={cn("h-10 appearance-none pr-10", controlClasses, className)} {...props}>
        {children}
      </select>
      <ChevronDown
        strokeWidth={1.5}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
