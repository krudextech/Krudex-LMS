import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { AuthSkeleton } from "@/features/auth/components/auth-skeleton";
import { TextLink } from "@/features/auth/components/text-link";
import { getCurrentUser } from "@/lib/auth";
import { UpdatePasswordForm } from "./update-form";

export const metadata: Metadata = { title: "Set a new password" };

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <UpdatePasswordContent />
    </Suspense>
  );
}

// The reset email's link signs the user in, then lands here.
async function UpdatePasswordContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <AuthHeading title="This reset link isn't active">
          It may have expired or already been used. Request a new one to choose a new password.
        </AuthHeading>
        <TextLink href="/reset">Request a new reset link</TextLink>
      </div>
    );
  }
  return <UpdatePasswordForm />;
}
