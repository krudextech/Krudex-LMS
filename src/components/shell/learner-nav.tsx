import Link from "next/link";
import { Award, Bell, BookOpen, CalendarDays, House, Search } from "lucide-react";
import { IconButton } from "@/components/ui";
import { iconProps } from "./icon-props";
import { NavLink } from "./nav-link";
import { UserMenu, type ShellUser } from "./user-menu";

// `short` is the label under the icon in the phone tab bar.
const links = [
  { href: "/dashboard", label: "Dashboard", short: "Home", Icon: House },
  { href: "/my-learning", label: "My learning", short: "Learning", Icon: BookOpen, also: ["/grades", "/notes", "/saved"] },
  { href: "/calendar", label: "Calendar", short: "Calendar", Icon: CalendarDays },
  { href: "/courses", label: "Courses", short: "Courses", Icon: Search },
  { href: "/certificates", label: "Certificates", short: "Awards", Icon: Award },
];

/** Header links from 768px up; phones get LearnerTabBar instead. */
export function LearnerNav() {
  return (
    <nav aria-label="Main" className="hidden items-center md:flex lg:gap-1">
      {links.map((link) => (
        <NavLink key={link.href} href={link.href} also={link.also} variant="top" className="max-lg:px-2 max-lg:after:inset-x-2">
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}

type LearnerActionsProps = {
  user: ShellUser;
  unreadCount: number;
  /** Server action that ends the session. */
  signOutAction: () => void | Promise<void>;
};

export function LearnerActions({ user, unreadCount, signOutAction }: LearnerActionsProps) {
  return (
    <>
      <IconButton asChild label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}>
        <Link href="/notifications">
          <Bell strokeWidth={1.5} className="size-5" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-bg bg-accent px-1 text-xs font-medium leading-none text-accent-fg"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>
      </IconButton>
      <UserMenu user={user} signOutAction={signOutAction} />
    </>
  );
}

/** Phone navigation, within reach of the thumb. Render it last: it also holds its own height so the footer can scroll clear of it. */
export function LearnerTabBar() {
  return (
    <>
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
