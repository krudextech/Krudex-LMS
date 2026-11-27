import { useCallback, useState } from "react";
import { useToast } from "@/components/ui";
import { addNote, deleteNote } from "../actions";
import type { PlayerData } from "../queries";

export type Note = PlayerData["notes"][number];
export type NotesApi = ReturnType<typeof useNotes>;

const TEMP_PREFIX = "pending-";
export const isPendingNote = (id: string) => id.startsWith(TEMP_PREFIX);

/** Notes for one lesson with optimistic add and delete; each rolls back and shows a toast if the server refuses. */
export function useNotes(lessonId: string, initial: Note[], getPosition: () => number | null) {
  const { toast } = useToast();
  const [notes, setNotes] = useState<Note[]>(initial);
  const [draft, setDraft] = useState("");

  const add = useCallback(
    async (body: string) => {
      const tempId = `${TEMP_PREFIX}${crypto.randomUUID()}`;
      const positionSec = getPosition();
      setNotes((list) => [...list, { id: tempId, body, positionSec, createdAt: new Date().toISOString() }]);
      setDraft("");
      const res = await addNote({ lessonId, body, positionSec });
      if (!res.ok) {
        setNotes((list) => list.filter((n) => n.id !== tempId));
        setDraft((current) => current || body);
        toast({ title: "Note not saved", description: res.error.message, variant: "danger" });
        return;
      }
      setNotes((list) => list.map((n) => (n.id === tempId ? { ...n, id: res.data.id, createdAt: res.data.createdAt } : n)));
    },
    [lessonId, getPosition, toast],
  );

  const remove = useCallback(
    async (id: string) => {
      const index = notes.findIndex((n) => n.id === id);
      if (index < 0) return;
      const removed = notes[index];
      setNotes((list) => list.filter((n) => n.id !== id));
      const res = await deleteNote(id);
      // NOT_FOUND means it was already gone, which is the state we wanted.
      if (!res.ok && res.error.code !== "NOT_FOUND") {
        setNotes((list) => [...list.slice(0, index), removed, ...list.slice(index)]);
        toast({ title: "Note not deleted", description: res.error.message, variant: "danger" });
      }
    },
    [notes, toast],
  );

  return { notes, draft, setDraft, add, remove };
}
