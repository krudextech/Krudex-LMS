"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button, Field, Input, Textarea, useToast } from "@/components/ui";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { applyToTeach } from "../actions";

export function ApplicationForm() {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState<null>>(null);

  // Not a <form action>: React resets uncontrolled fields after such an action, which would wipe a long answer on an error.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await applyToTeach({
        headline: String(form.get("headline") ?? ""),
        expertise: String(form.get("expertise") ?? ""),
        sampleUrl: String(form.get("sampleUrl") ?? ""),
      });
      setState(res);
      // On success the page re-renders with the "under review" card in place of this form.
      if (res.ok) toast({ title: "Application sent", description: "We'll notify you when an admin has decided.", variant: "success" });
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-4">
      <Field label="Headline" hint="One line about you as a teacher, like Data analyst turned SQL teacher." error={fieldError(state, "headline")} required>
        <Input name="headline" />
      </Field>
      <Field
        label="Areas of expertise"
        hint="What would you teach, and what experience backs it up?"
        error={fieldError(state, "expertise")}
        required
      >
        <Textarea name="expertise" rows={6} />
      </Field>
      <Field label="Link to past work" hint="Optional. A portfolio, course, article or talk." error={fieldError(state, "sampleUrl")}>
        <Input name="sampleUrl" type="url" inputMode="url" autoComplete="url" placeholder="https://" />
      </Field>
      <FormAlert message={formError(state)} />
      <Button type="submit" loading={pending} className="self-start">
        Send application
      </Button>
    </form>
  );
}
