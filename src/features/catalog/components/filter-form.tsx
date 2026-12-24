"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { catalogHref, parseFilters } from "../schemas";

/** Submits itself when a select changes, and navigates without a full page load. Without JavaScript it is a plain GET form. */
export function FilterForm({ values, children }: { values: Record<string, string>; children: ReactNode }) {
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();

  // The form stays mounted across navigations, so its fields must follow the URL when a filter chip or the back button changes it.
  // Not on mount: a choice made before hydration would be wiped just before it is submitted.
  const state = JSON.stringify(values);
  const applied = useRef(state);
  useEffect(() => {
    if (applied.current === state) return;
    applied.current = state;
    for (const [name, value] of Object.entries(JSON.parse(state) as Record<string, string>)) {
      const field = ref.current?.elements.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = value;
    }
  }, [state]);

  return (
    <form
      ref={ref}
      action="/courses"
      method="get"
      role="search"
      aria-label="Search and filter courses"
      className="flex flex-col gap-4"
      onChange={(e) => {
        if (e.target instanceof HTMLSelectElement) e.currentTarget.requestSubmit();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const entries = [...new FormData(e.currentTarget)].map(([name, value]) => [name, String(value)]);
        router.push(catalogHref(parseFilters(Object.fromEntries(entries))), { scroll: false });
      }}
    >
      {children}
    </form>
  );
}
