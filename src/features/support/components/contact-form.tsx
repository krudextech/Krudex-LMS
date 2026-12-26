"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { sendMessage } from "../actions";
import { SUPPORT_TOPICS, type SupportTopic } from "../schemas";

export function ContactForm({ name = "", email = "" }: { name?: string; email?: string }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FormState<null>>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // Not a <form action>: React resets uncontrolled fields after such an action, which would wipe a long message on an error.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    startTransition(async () => {
      const res = await sendMessage({
        name: value("name"),
        email: value("email").trim(),
        topic: value("topic") as SupportTopic,
        message: value("message"),
        website: value("website"),
      });
      setState(res);
      if (res.ok) setSentTo(value("email").trim());
    });
  }

  if (sentTo) {
    return (
      <Card as="section" role="status" className="flex flex-col items-start gap-3">
        <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-8 text-success" />
        <h2 className="text-xl">Message sent</h2>
        <p className="max-w-prose break-words text-sm text-muted">A person will read it and answer at {sentTo}.</p>
        <Button variant="secondary" onClick={() => { setSentTo(null); setState(null); }}>
          Send another message
        </Button>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative flex min-w-0 flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" error={fieldError(state, "name")} required>
          <Input name="name" autoComplete="name" defaultValue={name} maxLength={120} />
        </Field>
        <Field label="Email" error={fieldError(state, "email")} required>
          <Input name="email" type="email" autoComplete="email" defaultValue={email} maxLength={254} />
        </Field>
      </div>
      <Field label="What is this about?" error={fieldError(state, "topic")} required>
        <Select name="topic" defaultValue="">
          <option value="" disabled>
            Choose a topic
          </option>
          {Object.entries(SUPPORT_TOPICS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Message" hint="For a course problem, name the course and lesson." error={fieldError(state, "message")} required>
        <Textarea name="message" rows={7} maxLength={4000} />
      </Field>
      <div hidden>
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <FormAlert message={formError(state)} />
      <Button type="submit" loading={pending} className="self-start">
        Send message
      </Button>
    </form>
  );
}
