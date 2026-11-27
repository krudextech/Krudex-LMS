"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui";

type CompleteBarProps = {
  done: boolean;
  /** Resolves true when the server accepted the completion. */
  onComplete: () => Promise<boolean>;
  nextHref: string | null;
  /** Video lessons complete on their own at 90%, so the button is a quiet fallback there. */
  quiet?: boolean;
};

/** "Mark complete" until the lesson is done, then a confirmation and the way forward. */
export function CompleteBar({ done, onComplete, nextHref, quiet = false }: CompleteBarProps) {
  const [pending, setPending] = useState(false);

  if (done) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
          <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Lesson complete
        </p>
        {nextHref && (
          <Button asChild>
            <Link href={nextHref}>Next lesson</Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <Button
        variant={quiet ? "secondary" : "primary"}
        loading={pending}
        onClick={async () => {
          setPending(true);
          await onComplete();
          setPending(false);
        }}
      >
        Mark complete
      </Button>
    </div>
  );
}
