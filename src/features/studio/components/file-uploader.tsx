"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button, ProgressBar, useToast } from "@/components/ui";
import type { ActionResult } from "@/lib/action";
import { formatBytes, UPLOAD_RULES } from "@/lib/storage";
import { uploadFile, type UploadHandle } from "@/features/media/upload";

type Props = {
  kind: "video" | "resource" | "cover";
  courseId: string;
  lessonId?: string;
  /** Visible on the button, e.g. "Upload video". */
  buttonLabel: string;
  /** Records the uploaded path on its row (attachMedia). The upload only counts as done when this succeeds. */
  attach: (upload: { path: string; file: File }) => Promise<ActionResult<null>>;
  onDone?: () => void;
};

type State = { phase: "idle" } | { phase: "uploading"; name: string; fraction: number } | { phase: "error"; message: string };

/** Picks a file, checks type and size before sending, uploads with progress and Cancel, then attaches it. */
export function FileUploader({ kind, courseId, lessonId, buttonLabel, attach, onDone }: Props) {
  const rule = UPLOAD_RULES[kind];
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const handle = useRef<UploadHandle | null>(null);
  const [state, setState] = useState<State>({ phase: "idle" });
  const [notice, setNotice] = useState("");

  useEffect(() => () => handle.current?.cancel(), []);

  const types = rule.mime.map((m) => m.split("/")[1].toUpperCase()).join(", ");

  async function start(file: File) {
    setNotice("");
    if (!(rule.mime as readonly string[]).includes(file.type)) {
      return setState({ phase: "error", message: `That file type isn't supported here. Use ${types}.` });
    }
    if (file.size > rule.maxBytes) {
      return setState({ phase: "error", message: `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(rule.maxBytes)}.` });
    }
    setState({ phase: "uploading", name: file.name, fraction: 0 });
    const upload = uploadFile(file, { kind, courseId, lessonId }, (fraction) =>
      setState({ phase: "uploading", name: file.name, fraction }),
    );
    handle.current = upload;
    try {
      const { path } = await upload.promise;
      const res = await attach({ path, file });
      if (!res.ok) return setState({ phase: "error", message: res.error.message });
      setState({ phase: "idle" });
      setNotice(`${file.name} uploaded.`);
      toast({ title: "Upload complete", description: file.name, variant: "success" });
      onDone?.();
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setState({ phase: "idle" });
        setNotice("Upload cancelled.");
      } else {
        setState({ phase: "error", message: e instanceof Error ? e.message : "The upload failed. Try again." });
      }
    } finally {
      handle.current = null;
    }
  }

  const uploading = state.phase === "uploading";
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <input
        ref={input}
        type="file"
        hidden
        accept={rule.mime.join(",")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void start(file);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={uploading} onClick={() => input.current?.click()}>
          <Upload strokeWidth={1.5} aria-hidden="true" className="size-5" />
          {buttonLabel}
        </Button>
        <p className="text-sm text-muted">
          {types}, up to {formatBytes(rule.maxBytes)}.
        </p>
      </div>
      {uploading && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <ProgressBar value={Math.round(state.fraction * 100)} label={`Uploading ${state.name}`} showLabel className="min-w-0 flex-1" />
          <Button variant="secondary" size="sm" onClick={() => handle.current?.cancel()}>
            Cancel upload
          </Button>
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {state.phase === "error" && <p className="text-sm font-medium text-danger">{state.message}</p>}
        {state.phase === "idle" && notice && <p className="text-sm text-muted">{notice}</p>}
      </div>
    </div>
  );
}
