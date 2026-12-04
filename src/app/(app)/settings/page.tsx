import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Button, Card, ThemeSwitcher } from "@/components/ui";
import { PasswordForm } from "@/features/profile/components/password-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { getInterestNames } from "@/features/profile/queries";
import { requireUser } from "@/lib/auth";
import { formatDuration } from "@/lib/format";

export const metadata: Metadata = { title: "Settings" };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <h2 id={id} className="text-xl">
        {title}
      </h2>
      {children}
    </Card>
  );
}

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const interests = await getInterestNames(user.interests);

  return (
    <div className="flex min-w-0 max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">Settings</h1>
        <p className="text-muted">Manage your profile, learning goals and how Krudex looks.</p>
      </div>

      <Section id="profile-heading" title="Profile">
        <ProfileForm fullName={user.fullName} bio={user.bio ?? ""} avatarUrl={user.avatarUrl} email={user.email} />
      </Section>

      <Section id="learning-heading" title="Learning">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-sm font-medium text-text">Interests</p>
            {interests.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {interests.map((name) => (
                  <li key={name}>
                    <Badge variant="accent">{name}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No interests chosen yet.</p>
            )}
          </div>
          <p className="text-sm text-text">
            <span className="font-medium">Weekly goal: </span>
            {user.weeklyGoalMin ? formatDuration(user.weeklyGoalMin * 60) : "not set"}
          </p>
        </div>
        <Button asChild variant="secondary" className="self-start">
          <Link href="/onboarding">Change interests and goal</Link>
        </Button>
      </Section>

      <Section id="appearance-heading" title="Appearance">
        <p className="text-sm text-muted">Follow your device, or pick light or dark.</p>
        <div>
          <ThemeSwitcher />
        </div>
      </Section>

      <Section id="password-heading" title="Password">
        <PasswordForm />
      </Section>
    </div>
  );
}
