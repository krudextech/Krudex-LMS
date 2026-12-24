import { Suspense, type ReactNode } from "react";
import { AccountActions, AccountNav, AccountTabBar } from "@/components/shell/account-actions";
import { GuestFallback } from "@/components/shell/guest-fallback";
import { GuestActions, GuestNav, MarketingShell } from "@/components/shell/marketing-shell";

// Public pages. What the header shows depends on the session, so those parts stream in behind Suspense.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingShell
      nav={
        <Suspense fallback={<GuestFallback><GuestNav /></GuestFallback>}>
          <AccountNav />
        </Suspense>
      }
      account={
        <Suspense fallback={<GuestFallback><GuestActions /></GuestFallback>}>
          <AccountActions />
        </Suspense>
      }
      tabBar={
        <Suspense>
          <AccountTabBar />
        </Suspense>
      }
    >
      {children}
    </MarketingShell>
  );
}
