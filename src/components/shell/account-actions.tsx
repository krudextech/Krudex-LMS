import { signOut } from "@/features/auth/actions";
import { countUnread } from "@/features/notifications/queries";
import { getCurrentUser } from "@/lib/auth";
import { HideOnCoursePage } from "./hide-on-course-page";
import { LearnerActions, LearnerNav, LearnerTabBar } from "./learner-nav";
import { GuestActions, GuestNav } from "./marketing-shell";

// The parts of the public pages' shell that depend on the session. Render each inside <Suspense>.

/** The learner's own links when signed in, so opening the catalog does not swap the navigation. */
export async function AccountNav() {
  return (await getCurrentUser()) ? <LearnerNav /> : <GuestNav />;
}

export async function AccountActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;
  return (
    <LearnerActions
      user={{ fullName: user.fullName, avatarUrl: user.avatarUrl, role: user.role }}
      unreadCount={await countUnread(user.id)}
      signOutAction={signOut}
    />
  );
}

export async function AccountTabBar() {
  if (!(await getCurrentUser())) return null;
  return (
    <HideOnCoursePage>
      <LearnerTabBar />
    </HideOnCoursePage>
  );
}
