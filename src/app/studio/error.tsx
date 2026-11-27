"use client";

import { ErrorState } from "@/components/ui";

export default function StudioError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-3xl">
      <ErrorState titleAs="h1" message="We couldn't load this page. Check your connection and try again. Your saved work is safe." onRetry={reset} />
    </div>
  );
}
