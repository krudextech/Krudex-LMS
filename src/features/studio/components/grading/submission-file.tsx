"use client";

import { useEffect, useState } from "react";
import { Paperclip } from "lucide-react";
import { getSubmissionFileUrl } from "../../grading-actions";

type FileLink = { url: string } | { error: string } | null;

/** Fetches a one-hour signed link for the attached file when the submission opens. */
export function SubmissionFile({ submissionId, name }: { submissionId: string; name: string }) {
  const [link, setLink] = useState<FileLink>(null);

  useEffect(() => {
    let current = true;
    getSubmissionFileUrl(submissionId).then((result) => {
      if (current) setLink(result.ok ? { url: result.data.url } : { error: result.error.message });
    });
    return () => {
      current = false;
    };
  }, [submissionId]);

  return (
    <p aria-live="polite" className="flex min-w-0 items-center gap-2 text-sm">
      <Paperclip strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />
      {link && "url" in link ? (
        <a href={link.url} target="_blank" rel="noreferrer" className="min-w-0 break-all font-medium text-accent underline underline-offset-4">
          Open {name}
          <span className="sr-only"> (new tab)</span>
        </a>
      ) : link ? (
        <span className="text-danger">{link.error} Reload the page to try again.</span>
      ) : (
        <span className="text-muted">Preparing a link to {name}…</span>
      )}
    </p>
  );
}
