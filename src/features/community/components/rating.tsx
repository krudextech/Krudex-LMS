import { Star } from "lucide-react";
import { cn } from "@/lib/cn";

/** "4.6 (12 reviews)" with one star. Renders nothing until there is a review. */
export function Rating({ average, count, className }: { average: number | null; count: number | null; className?: string }) {
  if (average === null || !count) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm text-text", className)}>
      <Star strokeWidth={1.5} aria-hidden="true" className="size-4 fill-warning text-warning" />
      <span className="sr-only">Rated </span>
      <span className="font-medium tabular-nums">{average.toFixed(1)}</span>
      <span className="text-muted">
        <span className="sr-only">out of 5, </span>({count}
        <span className="sr-only"> {count === 1 ? "review" : "reviews"}</span>)
      </span>
    </span>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} strokeWidth={1.5} aria-hidden="true" className={cn("size-4", n <= rating ? "fill-warning text-warning" : "text-border-strong")} />
      ))}
    </span>
  );
}
