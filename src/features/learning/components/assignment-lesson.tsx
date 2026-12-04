"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Paperclip, X } from "lucide-react";
import { Badge, Button, Field, ProgressBar, Textarea, useToast } from "@/components/ui";
import { getMediaUrl } from "@/features/media/actions";
import { uploadFile, type UploadHandle } from "@/features/media/upload";
import { formatDate } from "@/lib/format";
import { formatBytes, mimeLabels, UPLOAD_RULES } from "@/lib/storage";
import { submitAssignment } from "../actions";
import type { PlayerData } from "../queries";

type AssignmentLessonProps = {
  courseId: string;
  lessonId: string;
  submission: PlayerData["submission"];
  canTrack: boolean;
  onResult: (result: { completed: boolean; courseCompleted: boolean }) => void;
};

const RULE = UPLOAD_RULES.submission;
const ACCEPT = RULE.mime.join(",");
const TYPE_LABEL = mimeLabels(RULE.mime);

/** Stored paths look like `course/user/{lessonId}-{uuid}-{name}`; show just the name. */
function fileNameFromPath(path: string): string {
  const last = path.split("/").pop() ?? path;
  return last.replace(/^[0-9a-f-]{36}-[0-9a-f-]{36}-/, "");
}

/** The learner's already-uploaded file, opened through a short-lived signed link. */
function SavedFileLink({ lessonId, path }: { lessonId: string; path: string }) {
  const { toast } = useToast();
  async function open() {
    const tab = window.open("", "_blank"); // opened synchronously so popup blockers allow it
    const res = await getMediaUrl({ submissionLessonId: lessonId });
    if (res.ok && tab) {
      tab.opener = null;
      tab.location.href = res.data.url;
    } else {
      tab?.close();
      toast({ title: "Couldn't open the file", description: res.ok ? "Allow pop-ups for this site and try again." : res.error.message, variant: "danger" });
    }
  }
  return (
    <button type="button" onClick={open} className="min-w-0 break-all text-left text-accent underline underline-offset-4">
      {fileNameFromPath(path)}
      <span className="sr-only"> (opens in a new tab)</span>
    </button>
  );
}

function checkFile(file: File): string | null {
  if (!(RULE.mime as readonly string[]).includes(file.type)) return `That file type isn't supported. Use ${TYPE_LABEL}.`;
  if (file.size > RULE.maxBytes) return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(RULE.maxBytes)}.`;
  return null;
}

export function AssignmentLesson({ courseId, lessonId, submission, canTrack, onResult }: AssignmentLessonProps) {
  const { toast } = useToast();
  const [text, setText] = useState(submission?.bodyText ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [keepExisting, setKeepExisting] = useState(true);
  const [inputKey, setInputKey] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [textError, setTextError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const upload = useRef<UploadHandle | null>(null);
  const headingId = useId();

  // Leaving the lesson mid-upload cancels it.
  useEffect(() => () => upload.current?.cancel(), []);

  if (!canTrack) {
    return <p className="max-w-prose text-sm text-muted">Enroll in the course to submit work for this assignment.</p>;
  }

  const existingPath = keepExisting ? (submission?.filePath ?? null) : null;

  if (submission?.status === "graded") {
    return (
      <section data-no-shortcuts aria-labelledby={headingId} className="flex max-w-[var(--measure)] flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={headingId} className="text-xl font-semibold text-text">
            Your submission
          </h2>
          <Badge variant="success">Graded</Badge>
        </div>
        <div role="note" className="flex flex-col gap-2 rounded-card border border-success bg-success-soft p-4">
          <p className="text-sm text-muted">Grade</p>
          <p className="text-3xl font-semibold text-text">{submission.grade ?? 0}/100</p>
          {submission.feedback && <p className="whitespace-pre-wrap break-words text-sm text-text">{submission.feedback}</p>}
        </div>
        {submission.bodyText && <p className="whitespace-pre-wrap break-words rounded-card border border-border bg-surface p-4 text-sm text-text">{submission.bodyText}</p>}
        {submission.filePath && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Paperclip strokeWidth={1.5} aria-hidden="true" className="size-4 shrink-0" />
            <SavedFileLink lessonId={lessonId} path={submission.filePath} />
          </p>
        )}
      </section>
    );
  }

  function pick(picked: File | undefined) {
    setFileError(null);
    if (!picked) return;
    const problem = checkFile(picked);
    if (problem) {
      setFileError(problem);
      setInputKey((k) => k + 1);
      return;
    }
    setFile(picked);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setTextError(null);
    const bodyText = text.trim();
    if (!bodyText && !file && !existingPath) {
      setTextError("Write an answer or attach a file.");
      return;
    }

    setSubmitting(true);
    let filePath = existingPath ?? undefined;
    if (file) {
      const handle = uploadFile(file, { kind: "submission", courseId, lessonId }, setProgress);
      upload.current = handle;
      try {
        filePath = (await handle.promise).path;
      } catch (err) {
        upload.current = null;
        setProgress(null);
        setSubmitting(false);
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setFormError(err instanceof Error ? err.message : "The upload failed. Try again.");
        }
        return;
      }
      upload.current = null;
      setProgress(null);
    }

    const res = await submitAssignment({ lessonId, bodyText: bodyText || undefined, filePath });
    setSubmitting(false);
    if (!res.ok) {
      setTextError(res.error.fieldErrors?.bodyText?.[0] ?? null);
      setFormError(res.error.fieldErrors?.bodyText ? null : res.error.message);
      return;
    }
    setFile(null);
    setKeepExisting(true);
    setInputKey((k) => k + 1);
    toast({ title: submission ? "Submission updated" : "Submission sent", description: "You can edit it until it's graded.", variant: "success" });
    onResult({ completed: true, courseCompleted: res.data.courseCompleted });
  }

  const attachmentName = file ? `${file.name} (${formatBytes(file.size)})` : existingPath ? fileNameFromPath(existingPath) : null;

  return (
    <section data-no-shortcuts aria-labelledby={headingId} className="flex max-w-[var(--measure)] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id={headingId} className="text-xl font-semibold text-text">
          Your submission
        </h2>
        {submission && <Badge variant="accent">Submitted</Badge>}
      </div>
      {submission && <p className="text-sm text-muted">Last saved <time dateTime={submission.updatedAt} suppressHydrationWarning>{formatDate(submission.updatedAt)}</time>. You can edit it until it&apos;s graded.</p>}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Your answer" hint="Write your answer, attach a file, or both." error={textError}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} rows={8} disabled={submitting} />
        </Field>

        {attachmentName ? (
          <div className="flex items-center justify-between gap-3 rounded-control border border-border px-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <Paperclip strokeWidth={1.5} aria-hidden="true" className="size-4 shrink-0 text-muted" />
              {!file && existingPath ? <SavedFileLink lessonId={lessonId} path={existingPath} /> : <span className="min-w-0 break-all">{attachmentName}</span>}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={submitting}
              aria-label="Remove attached file"
              onClick={() => {
                setFile(null);
                setKeepExisting(false);
                setInputKey((k) => k + 1);
              }}
            >
              <X strokeWidth={1.5} aria-hidden="true" className="size-4" />
              Remove
            </Button>
          </div>
        ) : (
          <Field label="Attach a file (optional)" hint={`${TYPE_LABEL}, up to ${formatBytes(RULE.maxBytes)}.`} error={fileError}>
            <input
              key={inputKey}
              type="file"
              accept={ACCEPT}
              disabled={submitting}
              onChange={(e) => pick(e.target.files?.[0])}
              className="w-full text-sm text-text file:mr-3 file:cursor-pointer file:rounded-control file:border file:border-border-strong file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-text hover:file:bg-surface-2"
            />
          </Field>
        )}

        {progress !== null && (
          <div className="flex items-end gap-3">
            <ProgressBar value={Math.round(progress * 100)} label="Uploading file" showLabel className="flex-1" />
            <Button variant="secondary" size="sm" onClick={() => upload.current?.cancel()}>
              Cancel
            </Button>
          </div>
        )}

        {formError && (
          <p role="alert" className="text-sm font-medium text-danger">
            {formError}
          </p>
        )}

        <div>
          <Button type="submit" disabled={submitting} loading={submitting && progress === null}>
            {submission ? "Update submission" : "Submit assignment"}
          </Button>
        </div>
      </form>
    </section>
  );
}
