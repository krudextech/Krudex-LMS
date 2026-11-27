import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/cn";

type NoAccessProps = {
  title?: string;
  /** Why access is denied and who can change that. */
  message: string;
  action?: ReactNode;
  className?: string;
};

export function NoAccess({ title = "You don't have access to this page", message, action, className }: NoAccessProps) {
  return (
    <div className={cn("flex items-start gap-4 rounded-card border border-border bg-surface p-6", className)}>
      <Lock strokeWidth={1.5} aria-hidden="true" className="mt-1 size-6 shrink-0 text-muted" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <h3 className="text-lg font-semibold text-text">{title}</h3>
        <p className="max-w-prose text-sm text-muted">{message}</p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}
