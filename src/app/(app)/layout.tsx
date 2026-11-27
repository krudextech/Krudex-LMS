import { Suspense, type ReactNode } from "react";
import { FrameSkeleton, SignedInFrame } from "@/components/shell/signed-in-frame";

// Signed-in learner area (dashboard, certificates, notifications, settings, onboarding).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <SignedInFrame area="app">{children}</SignedInFrame>
    </Suspense>
  );
}
