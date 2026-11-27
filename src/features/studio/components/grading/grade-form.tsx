"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Textarea, useToast } from "@/components/ui";
import type { ActionResult } from "@/lib/action";
import { gradeSubmission } from "../../actions";

type GradeFormProps = {
  submissionId: string;
  learnerName: string;
  /** Existing grade and feedback when the submission is being re-graded. */
  initialGrade: number | null;
  initialFeedback: string | null;
  /** Where to go after saving (the next ungraded submission); undefined stays on this one. */
  nextHref?: string;
};

export function GradeForm({ submissionId, learnerName, initialGrade, initialFeedback, nextHref }: GradeFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  // Controlled so a failed save keeps what the instructor typed (React resets uncontrolled fields after an action).
  const [grade, setGrade] = useState(initialGrade?.toString() ?? "");
  const [feedback, setFeedback] = useState(initialFeedback ?? "");
  const regrading = initialGrade !== null;

  // The target is read when the form is sent: saving revalidates the queue, which changes what "next" means.
  const [state, action, pending] = useActionState(async (prev: ActionResult<null> | null, form: FormData) => {
    const result = await gradeSubmission(prev, form);
    if (result.ok) {
      toast({ title: `Grade sent to ${learnerName}`, variant: "success" });
      if (nextHref) router.push(nextHref);
    }
    return result;
  }, null);

  const errors = state && !state.ok ? state.error : null;
  return (
    <form action={action} noValidate className="flex flex-col gap-4" aria-label={`Grade ${learnerName}'s submission`}>
      <input type="hidden" name="submissionId" value={submissionId} />
      <Field label="Grade (0 to 100)" required error={errors?.fieldErrors?.grade?.[0]} className="sm:w-48">
        <Input
          type="number"
          name="grade"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        />
      </Field>
      <Field label={`Feedback for ${learnerName}`} required error={errors?.fieldErrors?.feedback?.[0]} hint="They see this with the grade, and get a notification.">
        <Textarea name="feedback" rows={6} maxLength={5000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </Field>
      {errors && !errors.fieldErrors && (
        <p role="alert" className="rounded-control border border-danger bg-danger-soft px-3 py-2 text-sm text-text">
          {errors.message}
        </p>
      )}
      <div>
        <Button type="submit" loading={pending}>
          {regrading ? "Update grade" : "Send grade"}
        </Button>
      </div>
    </form>
  );
}
