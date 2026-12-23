import Link from "next/link";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui";
import { LENGTH_BUCKETS, LEVEL_LABEL } from "@/lib/format";
import { catalogHref, type CatalogFilters } from "../schemas";

type Category = { slug: string; name: string };

/** A plain GET form: the URL is the state, so it works without JavaScript and results are shareable. */
export function CatalogFilterForm({
  filters,
  categories,
}: {
  filters: CatalogFilters;
  categories: Category[];
}) {
  const activeCount =
    [filters.category, filters.level, filters.length].filter(Boolean).length +
    (filters.sort !== "newest" ? 1 : 0);
  return (
    <form
      action="/courses"
      method="get"
      role="search"
      aria-label="Search and filter courses"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Search courses" className="min-w-0 flex-1">
          <Input
            type="search"
            name="q"
            defaultValue={filters.q ?? ""}
            maxLength={100}
            placeholder="SQL, accessibility, A/B tests"
          />
        </Field>
        <Button type="submit" className="sm:w-auto">
          <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Search
        </Button>
      </div>
      {/* Closed on phones behind a native disclosure; from 640px the panel is always shown (summary hidden where
          ::details-content is supported, otherwise it stays as a working toggle). Works without JavaScript. */}
      <details className="group [&::details-content]:sm:[content-visibility:visible]">
        <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-pill border border-border-strong bg-surface px-4 text-sm font-medium text-text hover:bg-surface-2 supports-[selector(::details-content)]:sm:hidden [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal
            strokeWidth={1.5}
            aria-hidden="true"
            className="size-5"
          />
          Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-accent-soft px-2 text-xs text-text">
              {activeCount}
              <span className="sr-only"> active</span>
            </span>
          )}
          <ChevronDown
            strokeWidth={1.5}
            aria-hidden="true"
            className="size-4 text-muted transition-transform duration-[var(--duration-fast)] ease-out group-open:rotate-180"
          />
        </summary>
        <div className="grid gap-3 pt-3 sm:grid-cols-2 sm:rounded-card sm:border sm:border-border sm:bg-surface sm:p-4 lg:grid-cols-4">
          <Field label="Category">
            <Select name="category" defaultValue={filters.category ?? ""}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Level">
            <Select name="level" defaultValue={filters.level ?? ""}>
              <option value="">Any level</option>
              {Object.entries(LEVEL_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Length">
            <Select name="length" defaultValue={filters.length ?? ""}>
              <option value="">Any length</option>
              {Object.entries(LENGTH_BUCKETS).map(([value, bucket]) => (
                <option key={value} value={value}>
                  {bucket.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sort by">
            <Select name="sort" defaultValue={filters.sort}>
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
              <option value="rating">Highest rated</option>
            </Select>
          </Field>
        </div>
      </details>
    </form>
  );
}

/** Active filters as removable chips plus a "Clear filters" link. Renders nothing when no filter is set. */
export function ActiveFilters({
  filters,
  categories,
}: {
  filters: CatalogFilters;
  categories: Category[];
}) {
  const chips: { label: string; href: string }[] = [];
  const without = (key: keyof CatalogFilters) =>
    catalogHref({ ...filters, [key]: undefined, page: 1 });
  if (filters.q)
    chips.push({ label: `Search: ${filters.q}`, href: without("q") });
  if (filters.category) {
    chips.push({
      label:
        categories.find((c) => c.slug === filters.category)?.name ??
        filters.category,
      href: without("category"),
    });
  }
  if (filters.level)
    chips.push({ label: LEVEL_LABEL[filters.level], href: without("level") });
  if (filters.length)
    chips.push({
      label: LENGTH_BUCKETS[filters.length].label,
      href: without("length"),
    });
  if (chips.length === 0) return null;

  return (
    <ul
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2"
    >
      {chips.map((chip) => (
        <li key={chip.label} className="min-w-0">
          <Link
            href={chip.href}
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-border-strong bg-surface py-1 pl-3 pr-2 text-sm text-text transition-colors duration-[var(--duration-fast)] hover:bg-surface-2"
          >
            <span className="truncate">{chip.label}</span>
            <X
              strokeWidth={1.5}
              aria-hidden="true"
              className="size-4 shrink-0 text-muted"
            />
            <span className="sr-only">Remove filter</span>
          </Link>
        </li>
      ))}
      <li>
        <Link
          href={catalogHref({ sort: filters.sort })}
          className="text-sm text-accent underline underline-offset-4"
        >
          Clear filters
        </Link>
      </li>
    </ul>
  );
}
