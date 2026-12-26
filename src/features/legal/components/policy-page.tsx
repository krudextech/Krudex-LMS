import type { ReactNode } from "react";
import { BUSINESS, policiesReady } from "@/lib/business";
import { formatDate } from "@/lib/format";

/** A value from src/lib/business.ts, or a visible gap while it is missing. */
export function Fact({ name, missing }: { name: keyof typeof BUSINESS; missing: string }) {
  const value = BUSINESS[name];
  return value ? <>{value}</> : <mark className="rounded-control bg-warning-soft px-1 text-warning">[{missing}]</mark>;
}

export function PolicyPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl">{title}</h1>
        {policiesReady && BUSINESS.policiesDate ? (
          <p className="text-sm text-muted">In effect since {formatDate(BUSINESS.policiesDate)}</p>
        ) : (
          <p role="note" className="rounded-card border border-warning bg-warning-soft px-4 py-3 text-sm text-warning">
            This is a draft. It is not in effect until the missing details are filled in and it has been reviewed.
          </p>
        )}
        <p className="max-w-prose text-lg text-muted">{intro}</p>
      </header>
      {children}
    </article>
  );
}

export function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex max-w-prose flex-col gap-3 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}
