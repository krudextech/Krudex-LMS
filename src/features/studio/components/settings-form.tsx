"use client";

import { useActionState, useState } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { LEVEL_LABEL } from "@/lib/format";
import { updateCourse } from "../actions";
import { LEVELS } from "../schemas";
import { SaveMessage } from "./save-message";
import { useUnsavedWarning } from "./use-save";

type Course = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  summary: string;
  outcomes: string[];
  category_id: string | null;
  level: string;
  status: string;
};

export function SettingsForm({ course, categories }: { course: Course; categories: { id: string; name: string }[] }) {
  const [state, action] = useActionState<FormState<null>, FormData>(updateCourse, null);
  // Controlled, so edits survive React resetting the form after a failed submit.
  const [title, setTitle] = useState(course.title);
  const [slug, setSlug] = useState(course.slug);
  const [subtitle, setSubtitle] = useState(course.subtitle ?? "");
  const [summary, setSummary] = useState(course.summary);
  const [outcomes, setOutcomes] = useState(course.outcomes.join("\n"));
  const [categoryId, setCategoryId] = useState(course.category_id ?? "");
  const [level, setLevel] = useState(course.level);

  // Compared with the server's copy, which is refreshed after every save.
  const dirty =
    title !== course.title ||
    slug !== course.slug ||
    subtitle !== (course.subtitle ?? "") ||
    summary !== course.summary ||
    outcomes.trim() !== course.outcomes.join("\n").trim() ||
    categoryId !== (course.category_id ?? "") ||
    level !== course.level;
  useUnsavedWarning(dirty);

  const saved = state?.ok && !dirty ? { ok: true, message: "All changes saved." } : null;

  return (
    <form action={action} noValidate className="flex max-w-2xl flex-col gap-6">
      <input type="hidden" name="id" value={course.id} />
      <Field label="Title" required error={fieldError(state, "title")}>
        <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} autoComplete="off" />
      </Field>
      <div className="flex flex-col gap-1">
        <Field
          label="URL"
          required
          error={fieldError(state, "slug")}
          hint={course.status === "published" ? "This course is published. Changing the URL breaks links people already have." : undefined}
        >
          <Input name="slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} maxLength={80} autoComplete="off" spellCheck={false} />
        </Field>
        <p className="break-all text-sm text-muted">
          Public address: <span className="font-medium text-text">krudex/courses/{slug || "your-course"}</span>
        </p>
      </div>
      <Field label="Subtitle" error={fieldError(state, "subtitle")} hint="One line under the title in the catalog.">
        <Input name="subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Summary" error={fieldError(state, "summary")} hint="What the course covers and who it is for. Required before you submit for review.">
        <Textarea name="summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="min-h-40" maxLength={5000} />
      </Field>
      <Field label="Learning outcomes" error={fieldError(state, "outcomes")} hint="One outcome per line, up to 12. Start each with a verb: “Write a window function that…”.">
        <Textarea name="outcomes" value={outcomes} onChange={(e) => setOutcomes(e.target.value)} className="min-h-40" />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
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
      </div>
      <FormAlert message={formError(state)} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Save settings</SubmitButton>
        <Button
          variant="ghost"
          disabled={!dirty}
          onClick={() => {
            setTitle(course.title);
            setSlug(course.slug);
            setSubtitle(course.subtitle ?? "");
            setSummary(course.summary);
            setOutcomes(course.outcomes.join("\n"));
            setCategoryId(course.category_id ?? "");
            setLevel(course.level);
          }}
        >
          Discard changes
        </Button>
        <SaveMessage status={saved} dirty={dirty} />
      </div>
    </form>
  );
}
