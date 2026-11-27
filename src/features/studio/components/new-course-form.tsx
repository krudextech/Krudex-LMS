"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Button, Field, Input, Select } from "@/components/ui";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { LEVEL_LABEL } from "@/lib/format";
import { createCourse } from "../actions";
import { LEVELS } from "../schemas";

export function NewCourseForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createCourse, null);
  // Dispatched from onSubmit (not the form `action` prop) so React does not reset the form after a failed submit;
  // a reset would snap the controlled selects back to their first option.
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [level, setLevel] = useState<string>("beginner");

  return (
    <form
      noValidate
      className="flex max-w-xl flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <Field label="Course title" required error={fieldError(state, "title")} hint="A clear promise beats a clever name. You can change it later.">
        <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} autoComplete="off" />
      </Field>
      <Field label="Category" required error={fieldError(state, "categoryId")}>
        <Select name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Level" required error={fieldError(state, "level")}>
        <Select name="level" value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABEL[l]}
            </option>
          ))}
        </Select>
      </Field>
      <FormAlert message={formError(state)} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={pending}>
          Create course
        </Button>
        <Button asChild variant="secondary">
          <Link href="/studio">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
