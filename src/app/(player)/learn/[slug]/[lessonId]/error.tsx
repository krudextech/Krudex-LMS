"use client";

import Link from "next/link";
import { ErrorState } from "@/components/ui";

export default function LessonError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl p-6">
      <h1 className="sr-only">Course player</h1>
      <ErrorState titleAs="h2"
        title="This lesson didn't load"
        message="Something went wrong while opening the lesson. Your progress is safe. Try again, or go back to your dashboard."
        onRetry={retry}
        action={
          <Link className="inline-flex h-10 items-center font-medium text-accent underline-offset-4 hover:underline" href="/dashboard">
            Go to dashboard
          </Link>
        }
      />
    </main>
  );
}
