import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

type PaginationProps = {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  /** URL for a page, so the current page lives in the address bar (e.g. `/courses?page=3`). */
  hrefFor: (page: number) => string;
};

/** First, last and current +/- 1, with an ellipsis for each gap of two or more pages. */
export function pageItems(page: number, pageCount: number): (number | "ellipsis")[] {
  const shown = [1, pageCount, page - 1, page, page + 1]
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b)
    .filter((n, i, all) => n !== all[i - 1]);

  return shown.flatMap((n, i) => {
    const gap = n - (shown[i - 1] ?? 0);
    // A single missing page is shown instead of an ellipsis that would hide just one number.
    if (i === 0 || gap === 1) return [n];
    return gap === 2 ? [n - 1, n] : ["ellipsis" as const, n];
  });
}

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pagination">
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {page > 1 ? (
            <Button asChild variant="ghost">
              <Link href={hrefFor(page - 1)} rel="prev">
                <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-5" />
                <span className="max-sm:sr-only">Previous</span>
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" disabled>
              <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-5" />
              <span className="max-sm:sr-only">Previous</span>
            </Button>
          )}
        </li>
        {pageItems(page, pageCount).map((item, index) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${index}`} aria-hidden="true" className="px-2 text-muted">
              &hellip;
            </li>
          ) : (
            <li key={item}>
              <Button asChild variant={item === page ? "primary" : "ghost"} className="min-w-10 px-2">
                <Link
                  href={hrefFor(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                >
                  {item}
                </Link>
              </Button>
            </li>
          ),
        )}
        <li>
          {page < pageCount ? (
            <Button asChild variant="ghost">
              <Link href={hrefFor(page + 1)} rel="next">
                <span className="max-sm:sr-only">Next</span>
                <ChevronRight strokeWidth={1.5} aria-hidden="true" className="size-5" />
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" disabled>
              <span className="max-sm:sr-only">Next</span>
              <ChevronRight strokeWidth={1.5} aria-hidden="true" className="size-5" />
            </Button>
          )}
        </li>
      </ul>
    </nav>
  );
}
