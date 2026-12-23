"use client";

import { useState } from "react";
import { Button, Field, Input, Switch } from "@/components/ui";
import { formatDuration } from "@/lib/format";
import { saveLesson } from "../actions";
import type { LESSON_KINDS } from "../schemas";
import { SaveMessage } from "./save-message";
import { useSave, useUnsavedWarning } from "./use-save";

type Props = {
  courseId: string;
  lesson: {
    id: string;
    moduleId: string;
    kind: (typeof LESSON_KINDS)[number];
    title: string;
    durationMin: number;
    durationSec: number;
    isPreview: boolean;
    videoPath: string | null;
    dueAfterDays: number | null;
  };
};

export function LessonDetailsForm({ courseId, lesson }: Props) {
  const [title, setTitle] = useState(lesson.title);
  const [duration, setDuration] = useState(String(lesson.durationMin));
  const [isPreview, setIsPreview] = useState(lesson.isPreview);
  const savedDue = lesson.dueAfterDays === null ? "" : String(lesson.dueAfterDays);
  const [due, setDue] = useState(savedDue);
  const { pending, status, run, clear } = useSave();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  // An uploaded video sets the duration from the file itself; typing minutes would make the syllabus disagree with it.
  const fromVideo = lesson.kind === "video" && lesson.videoPath !== null;

  const dirty = title !== lesson.title || (!fromVideo && duration !== String(lesson.durationMin)) || isPreview !== lesson.isPreview || due !== savedDue;
  useUnsavedWarning(dirty);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    clear();
    const res = await run(
      () =>
        saveLesson({
          courseId,
          moduleId: lesson.moduleId,
          id: lesson.id,
          title,
          kind: lesson.kind,
          durationMin: fromVideo ? undefined : duration.trim() === "" ? 0 : duration,
          isPreview,
          dueAfterDays: lesson.kind === "assignment" ? (due.trim() === "" ? null : due) : undefined,
        }),
      { inline: true, success: "Lesson details saved." },
    );
    setFieldErrors(res.ok ? {} : (res.error.fieldErrors ?? {}));
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-4">
      <Field label="Lesson title" required error={fieldErrors.title?.[0]}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </Field>
      {fromVideo ? (
        <p className="text-sm text-text">
          Duration: <span className="font-medium">{formatDuration(lesson.durationSec)}</span>{" "}
          <span className="text-muted">(from the uploaded video)</span>
        </p>
      ) : (
        <Field label="Duration (minutes)" error={fieldErrors.durationMin?.[0]} hint="Shown to learners in the syllabus. Whole minutes, 0 to 600." className="sm:max-w-48">
          <Input type="number" inputMode="numeric" min={0} max={600} step={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
        </Field>
      )}
      {lesson.kind === "assignment" && (
        <Field
          label="Due after (days)"
          error={fieldErrors.dueAfterDays?.[0]}
          hint="Counted from the day each learner enrolls. Late work is accepted and marked late. Leave empty for no due date."
          className="sm:max-w-md"
        >
          <Input type="number" inputMode="numeric" min={1} max={365} step={1} value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      )}
      <Switch label="Free preview: anyone can watch this lesson without enrolling" checked={isPreview} onCheckedChange={setIsPreview} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending}>
          Save details
        </Button>
        <SaveMessage status={status} dirty={dirty && !pending} />
      </div>
    </form>
  );
}
