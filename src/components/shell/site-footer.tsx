import Link from "next/link";

/** Slim footer for the signed-in shells. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border px-4 py-6 text-sm text-muted sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <p>Krudex. Free courses, certificates you can verify.</p>
        <Link href="/courses" className="underline underline-offset-4 hover:text-text">
          Browse all courses
        </Link>
      </div>
    </footer>
  );
}
