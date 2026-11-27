"use client";

import { ErrorState } from "@/components/ui";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl">
      <ErrorState titleAs="h1" message="We couldn't load this admin page. Check your connection and try again." onRetry={reset} />
    </div>
  );
}
