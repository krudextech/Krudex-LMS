import Link from "next/link";
import { Button, Skeleton } from "@/components/ui";
import { getCurrentUser, isInstructor } from "@/lib/auth";

/** Instructors go straight to their Studio; everyone else applies. Reads the session, so render inside <Suspense>. */
export async function TeachCta() {
  const user = await getCurrentUser();
  return (
    <Button asChild>
      {user && isInstructor(user) ? <Link href="/studio">Go to your Studio</Link> : <Link href="/teach/apply">Apply to teach</Link>}
    </Button>
  );
}

export function TeachCtaSkeleton() {
  return <Skeleton className="h-10 w-40" />;
}
