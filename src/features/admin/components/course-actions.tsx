"use client";

import { useState } from "react";
import Link from "next/link";
import { Field, Button, Textarea } from "@/components/ui";
import type { CourseStatus } from "../queries";
import { reviewCourse } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { useAdminAction } from "./use-admin-action";

type CourseActionsProps = { id: string; slug: string; title: string; status: CourseStatus };

export function CourseActions({ id, slug, title, status }: CourseActionsProps) {
  const [dialog, setDialog] = useState<"return" | "archive" | null>(null);
  const [note, setNote] = useState("");
  const { run, pending } = useAdminAction();

  const close = (open: boolean) => {
    if (open) return;
    setDialog(null);
    setNote("");
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/learn/${slug}`}>
          Preview<span className="sr-only"> {title}</span>
        </Link>
      </Button>
      {status === "in_review" && (
        <Button
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() => run(() => reviewCourse({ courseId: id, decision: "publish" }), { success: "Course published", successDescription: title })}
        >
          Publish<span className="sr-only"> {title}</span>
        </Button>
      )}
      {status === "archived" && (
        <Button
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() => run(() => reviewCourse({ courseId: id, decision: "restore" }), { success: "Course restored", successDescription: `${title} is live again.` })}
        >
          Restore<span className="sr-only"> {title}</span>
        </Button>
      )}
      {status === "in_review" && (
        <Button variant="ghost" size="sm" onClick={() => setDialog("return")}>
          Return with note<span className="sr-only"> for {title}</span>
        </Button>
      )}
      {status !== "archived" && (
        <Button variant="danger" size="sm" onClick={() => setDialog("archive")}>
          Archive<span className="sr-only"> {title}</span>
        </Button>
      )}

      <ConfirmDialog
        open={dialog === "return"}
        onOpenChange={close}
        title={`Return "${title}"`}
        description="The course goes back to draft and the instructor is notified with your note. They can edit it and send it for review again."
        confirmLabel="Return course"
        confirmDisabled={note.trim() === ""}
        success="Course returned"
        successDescription="The instructor has been notified."
        action={() => reviewCourse({ courseId: id, decision: "return", note })}
      >
        <Field label="Note for the instructor" hint="Say what to change so they can fix it in one pass." required>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={5} />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "archive"}
        onOpenChange={close}
        title={`Archive "${title}"?`}
        description="It disappears from the catalog and learners can no longer find it. The instructor is notified, and you can restore it later."
        confirmLabel="Archive course"
        confirmVariant="danger"
        success="Course archived"
        successDescription={title}
        action={() => reviewCourse({ courseId: id, decision: "archive", note })}
      >
        <Field label="Note for the instructor" hint="Optional. Explain why, if it isn't obvious.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={4} />
        </Field>
      </ConfirmDialog>
    </div>
  );
}
