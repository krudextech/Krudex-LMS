"use client";

import Link from "next/link";
import { Button, ErrorState } from "@/components/ui";

export default function CourseError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <ErrorState titleAs="h1"
        message="We couldn't load this course. Check your connection and try again."
        onRetry={reset}
        action={
          <Button asChild variant="ghost">
            <Link href="/courses">Back to courses</Link>
          </Button>
        }
      />
    </div>
  );
}
