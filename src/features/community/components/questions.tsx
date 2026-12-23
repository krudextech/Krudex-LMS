"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { CircleCheck, MessageCircleQuestion, Trash2 } from "lucide-react";
import { Badge, Button, EmptyState, Field, IconButton, Input, Skeleton, Textarea, useToast } from "@/components/ui";
import { ConfirmDialog } from "@/features/studio/components/confirm-dialog";
import { formatRelative } from "@/lib/format";
import { askQuestion, deleteQuestion, deleteReply, listQuestions, listReplies, replyToQuestion, setResolved, type Question, type Reply } from "../actions";

const Time = ({ iso }: { iso: string }) => (
  <time dateTime={iso} suppressHydrationWarning>
    {formatRelative(iso)}
  </time>
);

/** Questions about one lesson, shown in the player's side panel. */
export function QuestionsPanel({ lessonId, canPost }: { lessonId: string; canPost: boolean }) {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const load = useCallback(async () => {
    const res = await listQuestions(lessonId);
    setError(res.ok ? null : res.error.message);
    if (res.ok) setQuestions(res.data);
  }, [lessonId]);
  useEffect(() => {
    let live = true;
    void listQuestions(lessonId).then((res) => {
      if (!live) return;
      if (res.ok) setQuestions(res.data);
      else setError(res.error.message);
    });
    return () => {
      live = false;
    };
  }, [lessonId]);

  if (asking) {
    return (
      <AskForm
        lessonId={lessonId}
        onCancel={() => setAsking(false)}
        onAsked={() => {
          setAsking(false);
          void load();
        }}
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {canPost && (
        <Button size="sm" variant="secondary" className="self-start" onClick={() => setAsking(true)}>
          <MessageCircleQuestion strokeWidth={1.5} aria-hidden="true" className="size-4" />
          Ask a question
        </Button>
      )}
      {error ? (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm text-danger">
          {error}
          <Button size="sm" variant="secondary" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : questions === null ? (
        <div aria-busy="true" aria-label="Loading questions" className="flex flex-col gap-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          titleAs="h3"
          title="No questions yet"
          description="Stuck on something in this lesson? Ask here. Your instructor and other learners can answer."
          className="gap-2 p-4 sm:flex-col sm:items-start sm:p-4"
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {questions.map((q) => (
            <li key={q.id}>
              <QuestionThread question={q} canPost={canPost} onChange={() => void load()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AskForm({ lessonId, onCancel, onAsked }: { lessonId: string; onCancel: () => void; onAsked: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ form?: string; title?: string; body?: string }>({});

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await askQuestion({ lessonId, title, body });
    setPending(false);
    if (res.ok) return onAsked();
    const fields = res.error.fieldErrors;
    setErrors(fields ? { title: fields.title?.[0], body: fields.body?.[0] } : { form: res.error.message });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Your question" required error={errors.title}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} autoFocus />
      </Field>
      <Field label="Details" hint="What did you try, and what happened?" error={errors.body}>
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} className="min-h-32" />
      </Field>
      {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={pending}>
          Post question
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** One question that opens to its replies. Replies load when it is first opened. */
export function QuestionThread({ question, canPost, context, onChange }: { question: Question; canPost: boolean; context?: React.ReactNode; onChange: () => void }) {
  const { toast } = useToast();
  const regionId = useId();
  const [open, setOpen] = useState(false);
  const [replies, setReplies] = useState<Reply[] | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);

  async function loadReplies() {
    const res = await listReplies(question.id);
    if (res.ok) setReplies(res.data);
    else toast({ title: "Couldn't load the replies", description: res.error.message, variant: "danger" });
  }
  function toggle() {
    setOpen(!open);
    if (!open) void loadReplies();
  }
  async function act(run: () => Promise<{ ok: true } | { ok: false; error: { message: string } }>, failure: string, after?: () => void) {
    setPending(true);
    const res = await run();
    setPending(false);
    if (!res.ok) return toast({ title: failure, description: res.error.message, variant: "danger" });
    after?.();
    onChange();
  }

  return (
    <article className="rounded-card border border-border bg-surface">
      <h3 className="text-sm">
        <button type="button" aria-expanded={open} aria-controls={regionId} onClick={toggle} className="flex w-full flex-col gap-1 rounded-card p-3 text-left hover:bg-surface-2">
          <span className="break-words font-medium text-text">{question.title}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-muted">
            <span>{question.authorName}</span>
            <Time iso={question.createdAt} />
            <span>
              {question.replyCount} {question.replyCount === 1 ? "reply" : "replies"}
            </span>
            {question.resolved && <Badge variant="success">Resolved</Badge>}
          </span>
        </button>
      </h3>
      {open && (
        <div id={regionId} className="flex flex-col gap-4 border-t border-border p-3">
          {context}
          {question.body && <p className="whitespace-pre-wrap break-words text-sm text-text">{question.body}</p>}
          {replies === null ? (
            <Skeleton className="h-12 w-full" />
          ) : (
            <ul aria-label="Replies" className="flex flex-col gap-3">
              {replies.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 border-l-2 border-border pl-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-text">{r.authorName}</span>
                    {r.byInstructor && <Badge variant="accent">Instructor</Badge>}
                    <Time iso={r.createdAt} />
                    {r.canDelete && (
                      <IconButton
                        label={`Delete reply by ${r.authorName}`}
                        size="sm"
                        className="ml-auto"
                        disabled={pending}
                        onClick={() => void act(() => deleteReply(r.id), "Couldn't delete the reply", () => void loadReplies())}
                      >
                        <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
                      </IconButton>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm text-text">{r.body}</p>
                </li>
              ))}
            </ul>
          )}
          {canPost && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                void act(() => replyToQuestion({ questionId: question.id, body: draft }), "Couldn't post your reply", () => {
                  setDraft("");
                  void loadReplies();
                });
              }}
            >
              <Field label="Your reply">
                <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={5000} rows={3} className="min-h-20" />
              </Field>
              <Button type="submit" size="sm" className="self-start" loading={pending} disabled={!draft.trim()}>
                Post reply
              </Button>
            </form>
          )}
          {question.canManage && canPost && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              <Button size="sm" variant="secondary" disabled={pending} onClick={() => void act(() => setResolved(question.id, !question.resolved), "Couldn't update the question")}>
                <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-4" />
                {question.resolved ? "Reopen" : "Mark resolved"}
              </Button>
              <ConfirmDialog
                danger
                title="Delete this question?"
                description="Its replies are deleted too. This can't be undone."
                confirmLabel="Delete question"
                onConfirm={() => act(() => deleteQuestion(question.id), "Couldn't delete the question")}
                trigger={
                  <Button size="sm" variant="ghost">
                    Delete
                  </Button>
                }
              />
            </div>
          )}
        </div>
      )}
    </article>
  );
}
