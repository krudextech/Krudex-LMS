import type { ReactNode } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button, IconButton, Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui";
import { NavLink } from "./nav-link";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";
import { Tagline, Wordmark } from "./wordmark";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/teach", label: "Teach on Krudex" },
  { href: "/verify", label: "Check a certificate" },
];

const footerLinks = [
  { href: "/courses", label: "Browse courses" },
  { href: "/contact", label: "Contact" },
  { href: "/teach", label: "Teach on Krudex" },
  { href: "/privacy", label: "Privacy" },
  { href: "/verify", label: "Check a certificate" },
  { href: "/terms", label: "Terms" },
];

/** Header links for visitors from 768px up; also the fallback while the session is read. */
export function GuestNav() {
  return (
    <nav aria-label="Main" className="hidden items-center md:flex lg:gap-1">
      {links.map((link) => (
        <NavLink key={link.href} href={link.href} variant="top" className="max-lg:px-2 max-lg:after:inset-x-2">
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Log in, Sign up and the phone menu for visitors; also the fallback while the session is read. */
export function GuestActions() {
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="max-md:hidden">
        <Link href="/login">Log in</Link>
      </Button>
      {/* No room for it beside search and the menu on the narrowest phones; the menu has it too. */}
      <Button asChild size="sm" className="max-[360px]:hidden">
        <Link href="/signup">Sign up free</Link>
      </Button>
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <IconButton label="Open menu">
              <Menu strokeWidth={1.5} className="size-5" />
            </IconButton>
          </SheetTrigger>
          <SheetContent title="Menu">
            <nav aria-label="Main" className="flex flex-col gap-1">
              {links.map((link) => (
                <SheetClose key={link.href} asChild>
                  <NavLink href={link.href} variant="side" className="-mx-3 min-h-12 text-base">
                    {link.label}
                  </NavLink>
                </SheetClose>
              ))}
            </nav>
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <SheetClose asChild>
                <Button asChild>
                  <Link href="/signup">Sign up free</Link>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button asChild variant="secondary">
                  <Link href="/login">Log in</Link>
                </Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

type MarketingShellProps = {
  children: ReactNode;
  /** These replace the visitor's version of each part; render each behind <Suspense> with that version as the fallback. */
  nav?: ReactNode;
  account?: ReactNode;
  tabBar?: ReactNode;
};

export function MarketingShell({ children, nav, account, tabBar }: MarketingShellProps) {
  return (
    <>
      <SkipLink />
      <SiteHeader publicDark home="/" nav={nav ?? <GuestNav />}>
        {account ?? <GuestActions />}
      </SiteHeader>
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
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-6 items-center text-text underline-offset-4 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
      {tabBar}
    </>
  );
}
