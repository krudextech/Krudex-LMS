import Link from "next/link";
import { cn } from "@/lib/cn";

/** Slim footer for the signed-in shells. `sidebar` pads the outer edge like a sidebar shell's main; otherwise it matches the app shell's `max-w-6xl px-4` column. */
export function SiteFooter({ sidebar = false }: { sidebar?: boolean }) {
  return (
    <footer className={cn("border-t border-border py-6 text-sm text-muted", sidebar && "px-4 sm:px-6 lg:px-8")}>
      <div className={cn("mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3", !sidebar && "px-4")}>
        <p>Krudex. Free courses, certificates you can verify.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/courses" className="underline underline-offset-4 hover:text-text">
            Browse all courses
          </Link>
          <Link href="/contact" className="underline underline-offset-4 hover:text-text">
            Contact
          </Link>
          <Link href="/privacy" className="underline underline-offset-4 hover:text-text">
            Privacy
          </Link>
          <Link href="/terms" className="underline underline-offset-4 hover:text-text">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
