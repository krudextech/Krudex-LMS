import type { ReactNode } from "react";
import { Menu } from "lucide-react";
import { Badge, IconButton, Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui";
import { NavLink } from "./nav-link";
import { SiteFooter } from "./site-footer";
import { SkipLink } from "./skip-link";
import { UserMenu, type ShellUser } from "./user-menu";
import { Wordmark } from "./wordmark";

export type SidebarItem = {
  href: string;
  label: string;
  icon: ReactNode;
  /** Match the exact path only. */
  end?: boolean;
  /** Draw a rule above this item to set it apart, e.g. "Back to learning". */
  separated?: boolean;
};

function SideNav({ label, items, closeOnNavigate }: { label: string; items: SidebarItem[]; closeOnNavigate?: boolean }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const link = (
            <NavLink href={item.href} end={item.end} variant="side">
              {item.icon}
              <span className="min-w-0">{item.label}</span>
            </NavLink>
          );
          return (
            <li key={item.href} className={item.separated ? "mt-3 border-t border-border pt-3" : undefined}>
              {closeOnNavigate ? <SheetClose asChild>{link}</SheetClose> : link}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type SidebarShellProps = {
  /** Name of the area, shown beside the wordmark and used to label the navigation. */
  area: string;
  items: SidebarItem[];
  user: ShellUser;
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

/** Left sidebar from 1024px up; below that the same navigation opens in a Sheet. */
export function SidebarShell({ area, items, user, signOutAction, children }: SidebarShellProps) {
  const navLabel = `${area} navigation`;

  return (
    <>
      <SkipLink />
      <header className="sticky top-0 z-40 border-b border-border bg-bg">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <IconButton label={`Open ${area} navigation`}>
                  <Menu strokeWidth={1.5} className="size-5" />
                </IconButton>
              </SheetTrigger>
              <SheetContent side="left" title={area}>
                <SideNav label={navLabel} items={items} closeOnNavigate />
              </SheetContent>
            </Sheet>
          </div>
          <Wordmark href="/dashboard" className="text-3xl" />
          <Badge variant="accent">{area}</Badge>
          <div className="ml-auto">
            <UserMenu user={user} signOutAction={signOutAction} />
          </div>
        </div>
      </header>
      <div className="flex flex-1">
        <div className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">
          <div className="sticky top-16 p-4">
            <SideNav label={navLabel} items={items} />
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 focus:outline-none sm:p-6 lg:p-8">
            {children}
          </main>
          <SiteFooter sidebar />
        </div>
      </div>
    </>
  );
}
