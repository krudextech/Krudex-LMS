"use client";

import { useActionState, useState } from "react";
import { Field, Input } from "@/components/ui";
import { requestPasswordReset } from "@/features/auth/actions";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { CheckInbox } from "@/features/auth/components/check-inbox";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { TextLink } from "@/features/auth/components/text-link";

export function ResetForm() {
  const [email, setEmail] = useState("");
  const [state, action] = useActionState<FormState<{ email: string }>, FormData>(requestPasswordReset, null);
  const [dismissed, setDismissed] = useState<unknown>(null);

  if (state?.ok && state !== dismissed) {
    return (
      <CheckInbox title="Check your email" onBack={() => setDismissed(state)}>
        If an account exists for <strong className="font-medium text-text">{state.data.email}</strong>, we&apos;ve sent a
        reset link.
      </CheckInbox>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Reset your password">Enter your email and we&apos;ll send you a link to choose a new password.</AuthHeading>
      <form action={action} noValidate className="flex flex-col gap-4">
        <Field label="Email" error={fieldError(state, "email")} required>
          <Input name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <FormAlert message={formError(state)} />
        <SubmitButton>Send reset link</SubmitButton>
      </form>
      <p className="text-sm text-muted">
        Remembered it? <TextLink href="/login">Log in</TextLink>
      </p>
    </div>
  );
}
