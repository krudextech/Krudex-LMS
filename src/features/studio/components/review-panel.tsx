"use client";

import { useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Circle } from "lucide-react";
import { Button } from "@/components/ui";
import { deleteDraftCourse, submitForReview } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { useSave } from "./use-save";

const EXPLAIN: Record<string, string> = {
  draft: "This course is a draft. Only you can see it. When everything below is done, submit it and an admin will review it.",
  in_review: "Submitted. An admin will publish it or return it to you with a note. You can keep editing meanwhile.",
  published: "This course is live in the catalog. Edits you make go live immediately.",
  archived: "An admin archived this course. It is no longer in the catalog; enrolled learners keep access.",
};

type Props = { courseId: string; status: string; reviewNote: string | null; problems: string[] };

export function ReviewPanel({ courseId, status, reviewNote, problems }: Props) {
  const router = useRouter();
  const { run } = useSave();
  const isDraft = status === "draft";

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <p className="text-sm text-muted">{EXPLAIN[status] ?? ""}</p>

      {isDraft && reviewNote && (
        <div className="flex items-start gap-3 rounded-card border border-warning bg-warning-soft p-4">
          <CircleAlert strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="text-base font-semibold text-text">Returned with a note</h3>
            <p className="whitespace-pre-line break-words text-sm text-text">{reviewNote}</p>
          </div>
        </div>
      )}

      {isDraft && (
        <>
          <h3 className="text-base font-semibold text-text">Before you submit</h3>
          {problems.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-text">
              <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-success" />
              Everything is in place: summary, outcomes, modules and lesson content.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {problems.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-text">
                  <Circle strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                  <span className="min-w-0">
                    <span className="sr-only">Still to do: </span>
                    {p}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div>
            <ConfirmDialog
              title="Submit for review?"
              description="An admin will read it before it goes live. While it is in review you can still edit, but you can't delete the course."
              confirmLabel="Submit for review"
              onConfirm={async () => {
                const res = await run(() => submitForReview(courseId), { success: "Submitted for review." });
                if (res.ok) router.refresh();
              }}
              trigger={<Button disabled={problems.length > 0}>Submit for review</Button>}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function DeleteDraft({ courseId, title }: { courseId: string; title: string }) {
  const { run } = useSave();
  return (
    <div className="flex max-w-2xl flex-col items-start gap-3">
      <p className="text-sm text-muted">Deleting a draft removes its modules, lessons and quizzes. This can&apos;t be undone.</p>
      <ConfirmDialog
        danger
        title="Delete this draft?"
        description={`“${title}” and everything in it will be permanently deleted.`}
        confirmLabel="Delete draft"
        // The action redirects to /studio on success.
        onConfirm={() => run(() => deleteDraftCourse(courseId))}
        trigger={<Button variant="danger">Delete draft</Button>}
      />
    </div>
  );
}
