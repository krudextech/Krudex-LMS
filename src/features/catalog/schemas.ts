import { z } from "zod";
import { LENGTH_BUCKETS } from "@/lib/format";

export const PAGE_SIZE = 24;

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

/** Catalog URL state. Anything malformed falls back to "not set", so a hand-edited URL never errors. */
export const catalogFilters = z.object({
  q: z.string().trim().min(1).max(100).optional().catch(undefined),
  category: slug.optional().catch(undefined),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional().catch(undefined),
  length: z.enum(Object.keys(LENGTH_BUCKETS) as [keyof typeof LENGTH_BUCKETS, ...(keyof typeof LENGTH_BUCKETS)[]]).optional().catch(undefined),
  sort: z.enum(["newest", "popular", "rating"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type CatalogFilters = z.infer<typeof catalogFilters>;

/** searchParams values can be arrays when a key repeats; take the first. */
export function parseFilters(raw: Record<string, string | string[] | undefined>): CatalogFilters {
  const first = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  return catalogFilters.parse(first);
}

/** /courses URL for a filter set; defaults are left out so URLs stay short and shareable. */
export function catalogHref(filters: Partial<CatalogFilters>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.level) params.set("level", filters.level);
  if (filters.length) params.set("length", filters.length);
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const qs = params.toString();
  return qs ? `/courses?${qs}` : "/courses";
}

/** Certificate codes are 10 hex characters, shown upper-case. */
export const certificateCode = z.string().trim().regex(/^[0-9a-fA-F]{10}$/);
