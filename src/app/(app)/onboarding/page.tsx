import type { Metadata } from "next";
import Link from "next/link";
import { Button, ErrorState } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Welcome to Krudex" };

// Reads the session and categories, so loading.tsx wraps it in Suspense.
export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  const supabase = await createClient();
  // Only topics that have something to learn from: skip categories with no published course.
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, glyph, courses!inner(id)")
    .eq("courses.status", "published")
    .order("position");
  const categories = data?.map(({ id, name, glyph }) => ({ id, name, glyph }));

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl text-text">Welcome to Krudex</h1>
        <p className="max-w-prose text-muted">
          Two quick choices help us suggest the right courses. You can change them later in settings.
        </p>
      </div>
      {error || !categories?.length ? (
        <ErrorState titleAs="h2"
          title="We couldn't load the topics"
          message="Refresh the page to try again, or skip this for now and set your interests later in settings."
          action={
            <Button asChild variant="secondary">
              <Link href="/dashboard">Skip for now</Link>
            </Button>
          }
        />
      ) : (
        <OnboardingForm
          categories={categories}
          initialInterests={user.interests.filter((id) => categories.some((c) => c.id === id))}
          initialGoal={user.weeklyGoalMin}
        />
      )}
    </div>
  );
}
