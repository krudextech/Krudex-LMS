import type { ReactNode } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { IconButton } from "@/components/ui";
import { NavLink } from "./nav-link";
import { SiteFooter } from "./site-footer";
import { SkipLink } from "./skip-link";
import { UserMenu, type ShellUser } from "./user-menu";
import { Wordmark } from "./wordmark";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/courses", label: "Courses" },
  { href: "/certificates", label: "Certificates" },
];

type AppShellProps = {
  user: ShellUser;
  unreadCount: number;
  /** Server action that ends the session. */
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

export function AppShell({ user, unreadCount, signOutAction, children }: AppShellProps) {
  return (
    <>
      <SkipLink />
      <header className="border-b border-border bg-bg">
        {/* On phones the nav wraps onto its own row under the wordmark and actions. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center px-4">
          <div className="flex h-16 items-center">
            <Wordmark href="/dashboard" />
          </div>
          <nav aria-label="Main" className="order-last flex w-full items-center gap-1 pb-2 sm:order-none sm:ml-8 sm:w-auto sm:pb-0">
            {links.map((link) => (
              <NavLink key={link.href} href={link.href} variant="top">
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex h-16 items-center gap-2">
            <IconButton
              asChild
              label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            >
              <Link href="/notifications">
                <Bell strokeWidth={1.5} className="size-5" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-medium leading-none text-accent-fg"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </IconButton>
            <UserMenu user={user} signOutAction={signOutAction} />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
