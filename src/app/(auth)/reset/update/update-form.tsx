"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui";
import { updatePassword } from "@/features/auth/actions";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { PasswordInput } from "@/features/auth/components/password-input";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { TextLink } from "@/features/auth/components/text-link";

export function UpdatePasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, null);
  const expired = state && !state.ok && state.error.code === "UNAUTHENTICATED";

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Set a new password">Choose a password you don&apos;t use anywhere else.</AuthHeading>
      <form action={action} noValidate className="flex flex-col gap-4">
        <Field label="New password" hint="At least 8 characters." error={fieldError(state, "password")} required>
          <PasswordInput name="password" autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={fieldError(state, "confirm")} required>
          <PasswordInput name="confirm" autoComplete="new-password" />
        </Field>
        <FormAlert message={formError(state)} />
        {expired && <TextLink href="/reset">Request a new reset link</TextLink>}
        <SubmitButton>Save new password</SubmitButton>
      </form>
    </div>
  );
}
