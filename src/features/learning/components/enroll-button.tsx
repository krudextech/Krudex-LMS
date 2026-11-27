"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, useToast, type ButtonVariant } from "@/components/ui";
import { enroll } from "../actions";

/** Enrolls in the course, then re-reads the lesson so the preview or locked state turns into the full lesson. */
export function EnrollButton({ courseId, variant = "primary" }: { courseId: string; variant?: ButtonVariant }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    const res = await enroll(courseId);
    if (!res.ok) {
      setPending(false);
      toast({ title: "Couldn't enroll", description: res.error.message, variant: "danger" });
      return;
    }
    toast({ title: "You're enrolled", description: "Your progress will be saved from here.", variant: "success" });
    router.refresh();
    setPending(false);
  }

  return (
    <Button variant={variant} loading={pending} onClick={onClick}>
      Enroll — free
    </Button>
  );
}
