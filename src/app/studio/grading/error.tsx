"use client";

import { ErrorState } from "@/components/ui";

export default function GradingError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState titleAs="h1" message="We couldn't load the grading queue. Check your connection and try again." onRetry={reset} />;
}
