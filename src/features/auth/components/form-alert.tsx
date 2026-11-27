import { cn } from "@/lib/cn";

/** The live region is always mounted so screen readers announce a message when it appears. */
export function FormAlert({ message, tone = "danger" }: { message?: string; tone?: "danger" | "warning" }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {message && (
        <p
          className={cn(
            "rounded-control border px-3 py-2 text-sm",
            tone === "danger" ? "border-danger bg-danger-soft text-danger" : "border-warning bg-warning-soft text-warning",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
