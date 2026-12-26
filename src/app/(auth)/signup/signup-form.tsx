"use client";

import { useActionState, useState } from "react";
import { Field, Input } from "@/components/ui";
import { signUp } from "@/features/auth/actions";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { CheckInbox } from "@/features/auth/components/check-inbox";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { PasswordInput } from "@/features/auth/components/password-input";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { TextLink } from "@/features/auth/components/text-link";
import { policiesReady } from "@/lib/business";

export function SignupForm({ next }: { next: string }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [state, action] = useActionState<FormState<{ email: string }>, FormData>(signUp, null);
  const [dismissed, setDismissed] = useState<unknown>(null);

  if (state?.ok && state !== dismissed) {
    return (
      <CheckInbox title="Check your email" onBack={() => setDismissed(state)}>
        We sent a link to <strong className="font-medium text-text">{state.data.email}</strong>. Open it to confirm your
        address and finish setting up your account.
      </CheckInbox>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Create your account">Free to join. Enroll in your first course in a minute.</AuthHeading>
      <form action={action} noValidate className="flex flex-col gap-4">
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="Full name" hint="Printed on your certificates." error={fieldError(state, "fullName")} required>
          <Input name="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Email" error={fieldError(state, "email")} required>
          <Input name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint="At least 8 characters." error={fieldError(state, "password")} required>
          <PasswordInput name="password" autoComplete="new-password" />
        </Field>
        <FormAlert message={formError(state)} />
        {policiesReady && (
          <p className="text-sm text-muted">
            By creating an account you agree to the <TextLink href="/terms">terms</TextLink> and the <TextLink href="/privacy">privacy policy</TextLink>.
          </p>
        )}
        <SubmitButton>Create account</SubmitButton>
      </form>
      <p className="text-sm text-muted">
        Already have an account? <TextLink href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Log in</TextLink>
      </p>
    </div>
  );
}
