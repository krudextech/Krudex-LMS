"use client";

import { ErrorState } from "@/components/ui";

export default function AnalyticsError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState titleAs="h2" message="We couldn't load this course's analytics. Check your connection and try again." onRetry={reset} />;
}
