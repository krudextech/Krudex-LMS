"use client";

import { ErrorState } from "@/components/ui";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorState titleAs="h1"
      title="We couldn't load your dashboard"
      message="Your courses and progress are safe. Check your connection and try again."
      onRetry={reset}
    />
  );
}
