import { Suspense, type ReactNode } from "react";
import { FrameSkeleton, SignedInFrame } from "@/components/shell/signed-in-frame";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <SignedInFrame area="studio">{children}</SignedInFrame>
    </Suspense>
  );
}
