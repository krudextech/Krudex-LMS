import Link from "next/link";
import type { ReactNode } from "react";
import { NoAccess, Skeleton } from "@/components/ui";
import { signOut } from "@/features/auth/actions";
import { countUnread } from "@/features/notifications/queries";
import { isAdmin, isInstructor, requireUser, type CurrentUser } from "@/lib/auth";
import { AdminShell } from "./admin-shell";
import { AppShell } from "./app-shell";
import { StudioShell } from "./studio-shell";
import { Wordmark } from "./wordmark";

type Area = "app" | "studio" | "admin";

const shellUser = (u: CurrentUser) => ({ fullName: u.fullName, avatarUrl: u.avatarUrl, role: u.role });

function SuspendedBanner() {
  return (
    <p role="status" className="mb-6 rounded-card border border-warning bg-warning-soft px-4 py-3 text-sm text-warning">
      Your account is suspended. You can still read your courses, but you can&apos;t enroll, submit work or make changes.
      If you think this is a mistake,{" "}
      <Link href="/contact" className="font-medium underline underline-offset-4">
        contact us
      </Link>
      {"."}
    </p>
  );
}

/**
 * Resolves the signed-in user and wraps the page in the right shell. Reads the session, so layouts render it
 * inside <Suspense fallback={<FrameSkeleton />}>. Role checks here are UX; RLS enforces access.
 */
export async function SignedInFrame({ area, children }: { area: Area; children: ReactNode }) {
  const user = await requireUser();
  const body = (
    <>
      {user.suspended && <SuspendedBanner />}
      {children}
    </>
  );

  if (area === "studio") {
    return (
      <StudioShell user={shellUser(user)} signOutAction={signOut}>
        {isInstructor(user) ? (
          body
        ) : (
          <NoAccess
            title="The Studio is for instructors"
            message="Apply to teach on Krudex. Once an admin approves you, you can build courses here."
            action={<Link className="font-medium text-accent underline-offset-4 hover:underline" href="/teach">Apply to teach</Link>}
          />
        )}
      </StudioShell>
    );
  }
  if (area === "admin") {
    return (
      <AdminShell user={shellUser(user)} signOutAction={signOut}>
        {isAdmin(user) ? (
          body
        ) : (
          <NoAccess
            title="Admins only"
            message="This area is for Krudex admins. If you need access, ask an existing admin."
            action={<Link className="font-medium text-accent underline-offset-4 hover:underline" href="/dashboard">Go to your dashboard</Link>}
          />
        )}
      </AdminShell>
    );
  }

  return (
    <AppShell user={shellUser(user)} unreadCount={await countUnread(user.id)} signOutAction={signOut}>
      {body}
    </AppShell>
  );
}

/** Placeholder with the shell's rough shape while the session is read. */
export function FrameSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-1 flex-col">
      <div className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
          <Wordmark href={null} className="text-3xl" />
          <Skeleton className="ml-auto size-8 rounded-full" />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96 max-w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}
