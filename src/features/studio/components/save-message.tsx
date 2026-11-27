import { cn } from "@/lib/cn";
import type { SaveStatus } from "./use-save";

/** Always mounted so screen readers announce a message when it appears. A failed save outranks "Unsaved changes". */
export function SaveMessage({ status, dirty }: { status: SaveStatus; dirty?: boolean }) {
  const failed = status !== null && !status.ok;
  const text = failed ? status.message : dirty ? "Unsaved changes" : (status?.message ?? "");
  return (
    <p aria-live="polite" className={cn("min-w-0 text-sm empty:hidden", failed ? "font-medium text-danger" : "text-muted")}>
      {text}
    </p>
  );
}
