"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui";
import { updatePassword } from "@/features/auth/actions";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { PasswordInput } from "@/features/auth/components/password-input";
import { SubmitButton } from "@/features/auth/components/submit-button";

/** On success updatePassword redirects to /dashboard. */
export function PasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, null);
  return (
    <form action={action} noValidate className="flex min-w-0 flex-col gap-4">
      <Field label="New password" hint="At least 8 characters." error={fieldError(state, "password")} required>
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password" error={fieldError(state, "confirm")} required>
        <PasswordInput name="confirm" autoComplete="new-password" />
      </Field>
      <FormAlert message={formError(state)} />
      <SubmitButton className="self-start">Change password</SubmitButton>
    </form>
  );
}
