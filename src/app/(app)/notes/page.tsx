import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { EmptySearch } from "@/components/art";
import { Button, EmptyState, Field, Input } from "@/components/ui";
import { LearningHeader } from "@/features/my-learning/components/learning-header";
import { searchNotes } from "@/features/my-learning/queries";
import { requireUser } from "@/lib/auth";
import { formatDate, formatTimestamp } from "@/lib/format";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : (raw ?? "")).trim().slice(0, 100);
  const user = await requireUser("/notes");
  const notes = await searchNotes(user, q);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <LearningHeader title="Notes" description="Everything you wrote down while learning. Only you can see it." />
      <form action="/notes" role="search" aria-label="Search your notes" className="flex max-w-xl items-end gap-2">
        <Field label="Search notes" className="min-w-0 flex-1">
          <Input type="search" name="q" defaultValue={q} maxLength={100} />
        </Field>
        <Button type="submit" variant="secondary">
          <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
          <span className="max-sm:sr-only">Search</span>
        </Button>
      </form>
      {notes.length === 0 ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptySearch />}
          title={q ? "No notes match your search" : "No notes yet"}
          description={q ? "Try another word, or clear the search." : "Open a lesson and press N to write one. On videos, notes remember the time."}
          action={
            q && (
              <Button asChild variant="secondary">
                <Link href="/notes">Clear search</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {notes.map((n) => (
            <li key={n.id} className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4">
              <p className="whitespace-pre-wrap break-words text-text">{n.body}</p>
              <div className="mt-auto text-sm">
                <Link href={n.href} className="break-words font-medium text-accent underline-offset-4 hover:underline">
                  {n.lessonTitle}
                </Link>
                <p className="text-muted">
                  {n.courseTitle}
                  {n.positionSec !== null && `, at ${formatTimestamp(n.positionSec)}`}, {formatDate(n.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
