import { Suspense, type ReactNode } from "react";
import { AccountActions } from "@/components/shell/account-actions";
import { GuestActions, MarketingShell } from "@/components/shell/marketing-shell";

// Public pages. The header's account area depends on the session, so it streams in behind Suspense.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MarketingShell
      account={
        <Suspense fallback={<GuestActions />}>
          <AccountActions />
        </Suspense>
      }
    >
      {children}
    </MarketingShell>
  );
}
