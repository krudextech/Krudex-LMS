import Link from "next/link";
import { Button } from "@/components/ui";
import { signOut } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth";
import { GuestActions } from "./marketing-shell";
import { UserMenu } from "./user-menu";

/** Marketing header actions: guest buttons, or "My learning" + account menu when signed in. Render inside <Suspense>. */
export async function AccountActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="max-sm:hidden">
        <Link href="/dashboard">My learning</Link>
      </Button>
      <UserMenu user={{ fullName: user.fullName, avatarUrl: user.avatarUrl, role: user.role }} signOutAction={signOut} />
    </>
  );
}
