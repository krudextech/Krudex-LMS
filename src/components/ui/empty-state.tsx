import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  illustration?: ReactNode;
  title: string;
  description: string;
  /** The one action that fixes the empty state, e.g. a "Browse courses" link. */
  action?: ReactNode;
  /** Heading level to fit the page outline. */
  titleAs?: "h2" | "h3" | "h4";
  className?: string;
};

export function EmptyState({ illustration, title, description, action, titleAs: Title = "h3", className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-6 rounded-card border border-dashed border-border-strong p-6 sm:flex-row sm:items-center sm:p-8",
        className,
      )}
    >
      {illustration && <div className="w-32 shrink-0 text-text sm:w-40">{illustration}</div>}
      <div className="flex min-w-0 flex-col items-start gap-2">
        <Title className="text-lg font-semibold text-text">{title}</Title>
        <p className="max-w-prose text-sm text-muted">{description}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}
