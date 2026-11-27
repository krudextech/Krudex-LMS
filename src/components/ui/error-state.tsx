import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

type ErrorStateProps = {
  title?: string;
  /** What failed and what the user can do about it. */
  message: string;
  /** Shows a "Try again" button. Needs a client component, since a function cannot be passed from a server one. */
  onRetry?: () => void;
  /** Alternative to `onRetry` for a link or any other server-renderable action. */
  action?: ReactNode;
  /** Heading level to fit the page outline; use h1 when the error replaces the whole page. */
  titleAs?: "h1" | "h2" | "h3";
  className?: string;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  action,
  titleAs: Title = "h3",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-4 rounded-card border border-danger bg-danger-soft p-6",
        className,
      )}
    >
      <TriangleAlert
        strokeWidth={1.5}
        aria-hidden="true"
        className="mt-1 size-6 shrink-0 text-danger"
      />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <Title className="text-lg font-semibold text-text">{title}</Title>
        <p className="max-w-prose text-sm text-text">{message}</p>
        {(onRetry || action) && (
          <div className="flex flex-wrap gap-3 pt-2">
            {onRetry && (
              <Button variant="secondary" onClick={onRetry}>
                Try again
              </Button>
            )}
            {action}
          </div>
        )}
      </div>
    </div>
  );
}
