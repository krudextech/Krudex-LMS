import type { ReactNode } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button, IconButton, Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui";
import { NavLink } from "./nav-link";
import { SkipLink } from "./skip-link";
import { Tagline, Wordmark } from "./wordmark";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/teach", label: "Teach on Krudex" },
];

/** Log in / Sign up buttons for visitors; also the fallback while the session is read. */
export function GuestActions() {
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild size="sm">
        <Link href="/signup">Sign up free</Link>
      </Button>
    </>
  );
}

/** `account` replaces the guest buttons (render it behind <Suspense fallback={<GuestActions />}>). */
export function MarketingShell({ children, account }: { children: ReactNode; account?: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header data-public-dark="" className="sticky top-0 z-40 border-b border-border bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Wordmark className="text-3xl" />
          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            {links.map((link) => (
              <NavLink key={link.href} href={link.href} variant="top">
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {account ?? <GuestActions />}
            <div className="sm:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <IconButton label="Open menu">
                    <Menu strokeWidth={1.5} className="size-5" />
                  </IconButton>
                </SheetTrigger>
                <SheetContent title="Menu">
                  <nav aria-label="Main" className="flex flex-col gap-1">
                    {[...links, { href: "/login", label: "Log in" }].map((link) => (
                      <SheetClose key={link.href} asChild>
                        <NavLink href={link.href} variant="side">
                          {link.label}
                        </NavLink>
                      </SheetClose>
                    ))}
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex max-w-sm flex-col gap-2">
            <Wordmark href={null} className="text-3xl" />
            <Tagline />
            <p className="text-sm text-muted">Free courses in data, design and code, with certificates you can verify.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm sm:items-end">
            <Link href="/courses" className="text-text underline-offset-4 hover:underline">
              Browse courses
            </Link>
            <Link href="/teach" className="text-text underline-offset-4 hover:underline">
              Teach on Krudex
            </Link>
            <Link href="/login" className="text-text underline-offset-4 hover:underline">
              Log in
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
