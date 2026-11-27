import { Suspense, type ReactNode } from "react";
import { FrameSkeleton, SignedInFrame } from "@/components/shell/signed-in-frame";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FrameSkeleton />}>
      <SignedInFrame area="admin">{children}</SignedInFrame>
    </Suspense>
  );
}
