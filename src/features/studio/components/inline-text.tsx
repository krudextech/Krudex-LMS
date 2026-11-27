"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { Button, IconButton, Input } from "@/components/ui";
import { cn } from "@/lib/cn";

type Props = {
  value: string;
  /** Names the thing being renamed for screen readers, e.g. "lesson title". */
  label: string;
  /** Resolves true when saved; the editor closes only then, so a failed save keeps the draft. */
  onSave: (value: string) => Promise<boolean>;
  className?: string;
  textClassName?: string;
};

/** Text with a rename button; Enter saves, Escape cancels. */
export function InlineText({ value, label, onSave, className, textClassName }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // Hand focus back to the rename button after the editor closes.
  useEffect(() => {
    if (wasEditing.current && !editing) renameButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  if (!editing) {
    return (
      <div className={cn("flex min-w-0 items-center gap-1", className)}>
        <span className={cn("min-w-0 break-words font-medium text-text", textClassName)}>{value}</span>
        <IconButton
          ref={renameButton}
          size="sm"
          label={`Rename ${label}`}
          onClick={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          <Pencil strokeWidth={1.5} aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
    );
  }

  return (
    <form
      className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
      onSubmit={async (e) => {
        e.preventDefault();
        const next = draft.trim();
        if (!next || next === value) return setEditing(false);
        setBusy(true);
        const saved = await onSave(next);
        setBusy(false);
        if (saved) setEditing(false);
      }}
    >
      <Input
        autoFocus
        aria-label={`New ${label}`}
        value={draft}
        maxLength={120}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        className="h-8 min-w-40 flex-1"
      />
      <Button type="submit" size="sm" loading={busy}>
        Save
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
        Cancel
      </Button>
    </form>
  );
}
