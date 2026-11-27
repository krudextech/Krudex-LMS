"use client";

import { useActionState, useState } from "react";
import { Field, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { sendMagicLink, signIn } from "@/features/auth/actions";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { CheckInbox } from "@/features/auth/components/check-inbox";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { PasswordInput } from "@/features/auth/components/password-input";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { TextLink } from "@/features/auth/components/text-link";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [email, setEmail] = useState("");
  const [signInState, signInAction] = useActionState<FormState, FormData>(signIn, null);
  const [linkState, linkAction] = useActionState<FormState<{ email: string }>, FormData>(sendMagicLink, null);
  const [dismissed, setDismissed] = useState<unknown>(null);

  if (linkState?.ok && linkState !== dismissed) {
    return (
      <CheckInbox title="Check your inbox" onBack={() => setDismissed(linkState)}>
        We sent a sign-in link to <strong className="font-medium text-text">{linkState.data.email}</strong>. Open it on this
        device to log in. It works once.
      </CheckInbox>
    );
  }

  const withQuery = next ? `?next=${encodeURIComponent(next)}` : "";
  const emailField = (state: FormState<unknown>) => (
    <Field label="Email" error={fieldError(state, "email")} required>
      <Input name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title="Log in">Welcome back. Pick up where you left off.</AuthHeading>
      {linkError && (
        <FormAlert tone="warning" message="That link has expired or was already used. Log in, or request a new link." />
      )}
      <Tabs defaultValue="password">
        <TabsList>
          <TabsTrigger value="password">Password</TabsTrigger>
          <TabsTrigger value="link">Email me a link</TabsTrigger>
        </TabsList>
        <TabsContent value="password">
          <form action={signInAction} noValidate className="flex flex-col gap-4">
            {next && <input type="hidden" name="next" value={next} />}
            {emailField(signInState)}
            <Field label="Password" error={fieldError(signInState, "password")} required>
              <PasswordInput name="password" autoComplete="current-password" />
            </Field>
            <FormAlert message={formError(signInState)} />
            <SubmitButton>Log in</SubmitButton>
            <TextLink href="/reset" className="text-sm">
              Forgot your password?
            </TextLink>
          </form>
        </TabsContent>
        <TabsContent value="link">
          <form action={linkAction} noValidate className="flex flex-col gap-4">
            {next && <input type="hidden" name="next" value={next} />}
            {emailField(linkState)}
            <FormAlert message={formError(linkState)} />
            <SubmitButton>Send sign-in link</SubmitButton>
          </form>
        </TabsContent>
      </Tabs>
      <p className="text-sm text-muted">
        New to Krudex? <TextLink href={`/signup${withQuery}`}>Sign up</TextLink>
      </p>
    </div>
  );
}
