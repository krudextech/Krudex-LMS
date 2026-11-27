"use client";

import { useRouter } from "next/navigation";
import { FileText, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui";
import { attachMedia } from "@/features/media/upload";
import { formatBytes } from "@/lib/storage";
import { deleteResource } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { FileUploader } from "./file-uploader";
import { useSave } from "./use-save";

type Props = { courseId: string; lessonId: string; resources: { id: string; name: string; sizeBytes: number }[] };

export function ResourcesPanel({ courseId, lessonId, resources }: Props) {
  const router = useRouter();
  const { run } = useSave();

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      {resources.length === 0 ? (
        <p className="text-sm text-muted">No files yet. Learners see attached files in the lesson&apos;s Resources tab.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-card border border-border">
          {resources.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-3">
              <FileText strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="break-words text-sm font-medium text-text">{r.name}</span>
                <span className="text-xs text-muted">{formatBytes(r.sizeBytes)}</span>
              </div>
              <ConfirmDialog
                danger
                title="Delete this file?"
                description={`“${r.name}” will be removed from the lesson and from storage.`}
                confirmLabel="Delete file"
                onConfirm={async () => {
                  const res = await run(() => deleteResource(r.id), { success: "File deleted." });
                  if (res.ok) router.refresh();
                }}
                trigger={
                  <IconButton size="sm" label={`Delete ${r.name}`}>
                    <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
                  </IconButton>
                }
              />
            </li>
          ))}
        </ul>
      )}
      <FileUploader
        kind="resource"
        courseId={courseId}
        lessonId={lessonId}
        buttonLabel="Upload a file"
        attach={({ path, file }) => attachMedia({ kind: "resource", courseId, lessonId, path, name: file.name, size: file.size })}
        onDone={() => router.refresh()}
      />
    </div>
  );
}
