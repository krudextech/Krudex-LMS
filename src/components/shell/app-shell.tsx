import type { ReactNode } from "react";
import Link from "next/link";
import { Award, Bell, BookOpen, CalendarDays, House, Search } from "lucide-react";
import { IconButton } from "@/components/ui";
import { iconProps } from "./icon-props";
import { NavLink } from "./nav-link";
import { SiteFooter } from "./site-footer";
import { SkipLink } from "./skip-link";
import { UserMenu, type ShellUser } from "./user-menu";
import { Wordmark } from "./wordmark";

// `short` is the label under the icon in the phone tab bar.
const links = [
  { href: "/dashboard", label: "Dashboard", short: "Home", Icon: House },
  { href: "/my-learning", label: "My learning", short: "Learning", Icon: BookOpen, also: ["/grades", "/notes", "/saved"] },
  { href: "/calendar", label: "Calendar", short: "Calendar", Icon: CalendarDays },
  { href: "/courses", label: "Courses", short: "Courses", Icon: Search },
  { href: "/certificates", label: "Certificates", short: "Awards", Icon: Award },
];

type AppShellProps = {
  user: ShellUser;
  unreadCount: number;
  /** Server action that ends the session. */
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

/** Links sit in the header from 768px up; phones get a tab bar at the bottom, within reach of the thumb. */
export function AppShell({ user, unreadCount, signOutAction, children }: AppShellProps) {
  return (
    <>
      <SkipLink />
      <header className="sticky top-0 z-40 border-b border-border bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
          <Wordmark href="/dashboard" />
          <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex lg:ml-8">
            {links.map((link) => (
              <NavLink key={link.href} href={link.href} also={link.also} variant="top" className="max-lg:px-2">
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <IconButton asChild label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}>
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
      {/* Holds the tab bar's height so the footer can scroll clear of it. */}
      <div aria-hidden="true" className="h-16 md:hidden" />
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {links.map(({ href, short, Icon, also }) => (
            <li key={href}>
              <NavLink href={href} also={also} variant="tab">
                <Icon {...iconProps} />
                {short}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
