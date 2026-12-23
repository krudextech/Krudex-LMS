"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { Button, Card, Field, IconButton, Input, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { deleteAnnouncement, postAnnouncement } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { useSave, useUnsavedWarning } from "./use-save";

type Announcement = { id: string; title: string; body: string; created_at: string };

export function Announcements({ courseId, announcements }: { courseId: string; announcements: Announcement[] }) {
  const router = useRouter();
  const { pending, run } = useSave();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  useUnsavedWarning(Boolean(title || body));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => postAnnouncement({ courseId, title, body }), { success: "Announcement sent." });
    setErrors(res.ok ? {} : (res.error.fieldErrors ?? {}));
    if (!res.ok) return;
    setTitle("");
    setBody("");
    router.refresh();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <h2 className="text-2xl">New announcement</h2>
        <Field label="Title" required error={errors.title?.[0]}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
        </Field>
        <Field label="Message" required error={errors.body?.[0]} hint="Every enrolled learner gets a notification. Markdown is supported.">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} className="min-h-32" />
        </Field>
        <Button type="submit" className="self-start" loading={pending}>
          Send to learners
        </Button>
      </form>
      <section aria-labelledby="sent-heading" className="flex flex-col gap-4">
        <h2 id="sent-heading" className="text-2xl">
          Sent
        </h2>
        {announcements.length === 0 ? (
          <p className="text-muted">You haven&apos;t sent any yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {announcements.map((a) => (
              <li key={a.id}>
                <Card as="article" className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-lg">{a.title}</h3>
                      <p className="text-sm text-muted">{formatDate(a.created_at)}</p>
                    </div>
                    <ConfirmDialog
                      danger
                      title="Delete this announcement?"
                      description="It disappears from the course page. Notifications already sent stay."
                      confirmLabel="Delete announcement"
                      onConfirm={async () => {
                        const res = await run(() => deleteAnnouncement(courseId, a.id), { success: "Announcement deleted." });
                        if (res.ok) router.refresh();
                      }}
                      trigger={
                        <IconButton label={`Delete ${a.title}`} size="sm">
                          <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
                        </IconButton>
                      }
                    />
                  </div>
                  <Markdown>{a.body}</Markdown>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
