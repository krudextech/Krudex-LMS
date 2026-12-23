"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Trash2 } from "lucide-react";
import { EmptySearch } from "@/components/art";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  EmptyState,
  Field,
  IconButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useToast,
} from "@/components/ui";
import { QuestionsPanel } from "@/features/community/components/questions";
import { getMediaUrl } from "@/features/media/actions";
import { formatBytes } from "@/lib/storage";
import { formatRelative, formatTimestamp } from "@/lib/format";
import type { PlayerData } from "../queries";
import { isPendingNote, type NotesApi } from "./use-notes";

export type SideTab = "notes" | "questions" | "resources";

type SidePanelProps = {
  tab: SideTab;
  onTab: (tab: SideTab) => void;
  lessonId: string;
  canNote: boolean;
  /** Enrolled learners, the instructor and admins; a free preview is not enough. */
  canDiscuss: boolean;
  canPost: boolean;
  notes: NotesApi;
  /** Video notes carry a timestamp that seeks the player; false for embeds and non-video lessons. */
  seekable: boolean;
  onSeek: (sec: number) => void;
  resources: PlayerData["resources"];
  /** Returns true once if the user asked (N) to jump straight to the note box. */
  consumeNoteFocus: () => boolean;
  focusSignal: number;
};

export function SidePanel({ tab, onTab, lessonId, canNote, canDiscuss, canPost, resources, ...notesProps }: SidePanelProps) {
  const active = tab === "notes" && !canNote ? (canDiscuss ? "questions" : "resources") : tab === "questions" && !canDiscuss ? "resources" : tab;
  return (
    <Tabs value={active} onValueChange={(v) => onTab(v as SideTab)} className="flex min-h-0 flex-1 flex-col">
      <TabsList aria-label="Lesson tools" className="gap-4">
        {canNote && <TabsTrigger value="notes">Notes</TabsTrigger>}
        {canDiscuss && <TabsTrigger value="questions">Questions</TabsTrigger>}
        <TabsTrigger value="resources">Resources{resources.length > 0 ? ` (${resources.length})` : ""}</TabsTrigger>
      </TabsList>
      {canNote && (
        <TabsContent value="notes" className="flex min-h-0 flex-1 flex-col">
          <NotesTab {...notesProps} />
        </TabsContent>
      )}
      {canDiscuss && (
        <TabsContent value="questions" className="min-h-0 flex-1 overflow-y-auto">
          <QuestionsPanel lessonId={lessonId} canPost={canPost} />
        </TabsContent>
      )}
      <TabsContent value="resources" className="min-h-0 flex-1 overflow-y-auto">
        <ResourcesTab resources={resources} />
      </TabsContent>
    </Tabs>
  );
}

function NotesTab({ notes, seekable, onSeek, consumeNoteFocus, focusSignal }: Pick<SidePanelProps, "notes" | "seekable" | "onSeek" | "consumeNoteFocus" | "focusSignal">) {
  const { notes: list, draft, setDraft, add, remove } = notes;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (consumeNoteFocus()) inputRef.current?.focus();
  }, [consumeNoteFocus, focusSignal]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [list.length]);

  function onSubmit(e?: FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (body) void add(body);
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        {list.length === 0 ? (
          <EmptyState
            titleAs="h3"
            title="No notes yet"
            description={seekable ? "Write a note while you watch. It's saved with the time, so you can jump back to it." : "Write down what you want to remember. Notes are private to you."}
            className="gap-2 p-4 sm:flex-col sm:items-start sm:p-4"
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {list.map((note) => (
              <li key={note.id} className="flex flex-col gap-1 border-b border-border pb-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
                    {note.positionSec !== null &&
                      (seekable ? (
                        <button
                          type="button"
                          onClick={() => onSeek(note.positionSec!)}
                          aria-label={`Jump to ${formatTimestamp(note.positionSec)} in the video`}
                          className="rounded-full bg-accent-soft px-2 py-1 font-medium text-accent hover:bg-surface-2"
                        >
                          {formatTimestamp(note.positionSec)}
                        </button>
                      ) : (
                        <span className="rounded-full bg-surface-2 px-2 py-1 font-medium text-text">{formatTimestamp(note.positionSec)}</span>
                      ))}
                    <time dateTime={note.createdAt} suppressHydrationWarning>
                      {formatRelative(note.createdAt)}
                    </time>
                  </div>
                  <IconButton label="Delete note" size="sm" disabled={isPendingNote(note.id)} onClick={() => setConfirmId(note.id)}>
                    <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
                  </IconButton>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-text">{note.body}</p>
              </li>
            ))}
          </ul>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="flex shrink-0 flex-col gap-2 border-t border-border pt-3">
        <Field label={seekable ? "Add a note at the current time" : "Add a note"} hint="Ctrl or Cmd + Enter to save.">
          <Textarea
            ref={inputRef}
            value={draft}
            maxLength={2000}
            rows={3}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") onSubmit();
            }}
            className="min-h-20"
          />
        </Field>
        <div>
          <Button type="submit" size="sm" variant="secondary" disabled={!draft.trim()}>
            Add note
          </Button>
        </div>
      </form>

      <Dialog open={confirmId !== null} onOpenChange={(open) => !open && setConfirmId(null)}>
        <DialogContent
          title="Delete this note?"
          description="This can't be undone."
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">Keep note</Button>
              </DialogClose>
              <Button
                variant="danger"
                onClick={() => {
                  if (confirmId) void remove(confirmId);
                  setConfirmId(null);
                }}
              >
                Delete note
              </Button>
            </>
          }
        />
      </Dialog>
    </>
  );
}

function ResourcesTab({ resources }: { resources: PlayerData["resources"] }) {
  const { toast } = useToast();
  const [openingId, setOpeningId] = useState<string | null>(null);

  async function open(id: string) {
    setOpeningId(id);
    // Opened up front so the popup blocker sees it as part of the click, then pointed at the signed link.
    const tab = window.open("about:blank", "_blank");
    const res = await getMediaUrl({ resourceId: id });
    setOpeningId(null);
    if (!res.ok) {
      tab?.close();
      toast({ title: "Couldn't open the file", description: res.error.message, variant: "danger" });
      return;
    }
    if (tab) {
      tab.opener = null;
      tab.location.href = res.data.url;
    } else {
      window.location.assign(res.data.url);
    }
  }

  if (resources.length === 0) {
    return (
      <EmptyState
        titleAs="h3"
        illustration={<EmptySearch />}
        title="No resources for this lesson"
        description="When the instructor attaches slides or files, they show up here."
        className="sm:flex-col sm:items-start sm:p-4"
      />
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {resources.map((r) => (
        <li key={r.id} className="flex items-center gap-3 rounded-card border border-border p-3">
          <FileText strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-medium text-text">{r.name}</p>
            <p className="text-xs text-muted">{formatBytes(r.sizeBytes)}</p>
          </div>
          <Button variant="secondary" size="sm" loading={openingId === r.id} onClick={() => void open(r.id)} aria-label={`Open ${r.name} in a new tab`}>
            Open
            <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
