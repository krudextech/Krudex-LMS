"use client";

import { ErrorState } from "@/components/ui";

export default function StudentsError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState titleAs="h2" message="We couldn't load this course's learners. Check your connection and try again." onRetry={reset} />;
}
