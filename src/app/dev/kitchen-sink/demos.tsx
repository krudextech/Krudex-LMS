"use client";

import { Button, ErrorState, useToast } from "@/components/ui";

export function ToastDemo() {
  const { toast } = useToast();

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={() => toast({ title: "Note saved", description: "Added at 04:12 in Window functions." })}>
        Neutral toast
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast({ variant: "success", title: "Lesson marked complete", description: "You are 4 of 14 lessons in." })}
      >
        Success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            variant: "danger",
            title: "Could not save your progress",
            description: "Check your connection and mark the lesson complete again.",
          })
        }
      >
        Danger toast
      </Button>
    </div>
  );
}

export function ErrorStateWithRetry() {
  const { toast } = useToast();

  return (
    <ErrorState
      message="We could not load your enrolled courses. Check your connection and try again."
      onRetry={() => toast({ title: "Retrying", description: "Loading your enrolled courses." })}
    />
  );
}
