import type { ReactNode } from "react";
import { LearnerActions, LearnerNav, LearnerTabBar } from "./learner-nav";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";
import type { ShellUser } from "./user-menu";

type AppShellProps = {
  user: ShellUser;
  unreadCount: number;
  /** Server action that ends the session. */
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

/** Links sit in the header from 768px up; phones get a tab bar at the bottom. */
export function AppShell({ user, unreadCount, signOutAction, children }: AppShellProps) {
  return (
    <>
      <SkipLink />
      <SiteHeader home="/dashboard" nav={<LearnerNav />}>
        <LearnerActions user={user} unreadCount={unreadCount} signOutAction={signOutAction} />
      </SiteHeader>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
      <LearnerTabBar />
    </>
  );
}
