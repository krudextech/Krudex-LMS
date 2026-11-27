"use client";

import { ErrorState } from "@/components/ui";

export default function CoursesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <ErrorState titleAs="h1" message="We couldn't load the course catalog. Check your connection and try again." onRetry={reset} />
    </div>
  );
}
