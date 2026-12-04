"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Badge, Button, Checkbox, Dialog, DialogClose, DialogContent, RadioGroup, RadioGroupItem } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { submitQuiz, type QuizResult } from "../actions";
import type { PlayerData } from "../queries";

const DEFAULT_PASS_SCORE = 70;

type Quiz = NonNullable<PlayerData["quiz"]>;
type Question = Quiz["questions"][number];

type QuizLessonProps = {
  lessonId: string;
  quiz: Quiz;
  /** null falls back to the database default. */
  passScore: number | null;
  /** 0 means unlimited. */
  maxAttempts: number;
  canTrack: boolean;
  /** Where "Continue" goes: the next lesson, or the course page after the last one. */
  continueHref: string;
  continueLabel: string;
  onResult: (result: { completed: boolean; courseCompleted: boolean }) => void;
};

type Phase = "review" | "taking" | "result";

const attemptsText = (left: number | null) =>
  left === null ? "Unlimited attempts" : left === 1 ? "1 attempt left" : `${left} attempts left`;

export function QuizLesson({ lessonId, quiz, passScore, maxAttempts, canTrack, continueHref, continueLabel, onResult }: QuizLessonProps) {
  const { questions, attempts } = quiz;
  const pass = passScore ?? DEFAULT_PASS_SCORE;
  const attemptsLeft = maxAttempts === 0 ? null : Math.max(0, maxAttempts - attempts.length);
  const passedBefore = attempts.some((a) => a.passed);

  const [phase, setPhase] = useState<Phase>(attempts.length > 0 ? "review" : "taking");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Moves focus to the new heading after a phase change, so keyboard and screen-reader users land on it.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) headingRef.current?.focus();
    mounted.current = true;
  }, [phase]);

  const promptId = useId();

  if (!canTrack) {
    return <p className="max-w-prose text-sm text-muted">Enroll in the course to take this quiz. It has {questions.length} questions.</p>;
  }
  if (questions.length === 0) {
    return <p className="max-w-prose text-sm text-muted">This quiz has no questions yet.</p>;
  }

  async function submit() {
    setConfirmOpen(false);
    setSubmitting(true);
    setError(null);
    const res = await submitQuiz({ lessonId, answers });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    setResult(res.data);
    setPhase("result");
    onResult({ completed: res.data.passed, courseCompleted: res.data.courseCompleted });
  }

  function startAttempt() {
    setAnswers({});
    setStep(0);
    setResult(null);
    setError(null);
    setPhase("taking");
  }

  if (phase === "review") {
    const best = Math.max(...attempts.map((a) => a.score));
    return (
      <section data-no-shortcuts aria-labelledby={promptId} className="flex max-w-[var(--measure)] flex-col gap-4">
        <h2 id={promptId} ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-text focus:outline-none">
          Your attempts
        </h2>
        <p className="text-sm text-muted">
          Best score {best}%. Pass mark {pass}%. {attemptsText(attemptsLeft)}.
        </p>
        <ol className="flex flex-col divide-y divide-border rounded-card border border-border">
          {attempts.map((a, i) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span className="text-text">
                Attempt {attempts.length - i}: <span className="font-medium">{a.score}%</span>
              </span>
              <span className="flex items-center gap-3">
                <Badge variant={a.passed ? "success" : "warning"}>{a.passed ? "Passed" : "Not passed"}</Badge>
                <time dateTime={a.createdAt} suppressHydrationWarning className="text-muted">
                  {formatDate(a.createdAt)}
                </time>
              </span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          {passedBefore ? (
            <Button asChild>
              <Link href={continueHref}>{continueLabel}</Link>
            </Button>
          ) : attemptsLeft === null || attemptsLeft > 0 ? (
            <Button onClick={startAttempt}>Retake quiz</Button>
          ) : (
            <p className="text-sm text-muted">You&apos;ve used all {maxAttempts} attempts for this quiz.</p>
          )}
        </div>
      </section>
    );
  }

  if (phase === "result" && result) {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const canRetry = !result.passed && (result.attemptsLeft === null || result.attemptsLeft > 0);
    return (
      <section data-no-shortcuts aria-labelledby={promptId} className="flex max-w-[var(--measure)] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id={promptId} ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-text focus:outline-none">
            {result.passed ? "You passed" : "Not passed this time"}
          </h2>
          <p role="status" className="text-sm text-muted">
            <span className="text-3xl font-semibold text-text">{result.score}%</span>
            <span className="ml-3">
              {result.correct} of {result.total} correct. Pass mark {result.passScore}%. {attemptsText(result.attemptsLeft)}.
            </span>
          </p>
        </div>
        <ol className="flex flex-col gap-4">
          {result.results.map((r, i) => {
            const question = byId.get(r.questionId);
            if (!question) return null;
            const chosen = (answers[r.questionId] ?? []).map((id) => question.options.find((o) => o.id === id)?.text).filter(Boolean);
            const Icon = r.correct ? CircleCheck : CircleX;
            return (
              <li key={r.questionId} className="flex gap-3 border-t border-border pt-4">
                <Icon strokeWidth={1.5} aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${r.correct ? "text-success" : "text-danger"}`} />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-sm font-medium text-text">
                    <span className="sr-only">{r.correct ? "Correct. " : "Incorrect. "}</span>
                    {i + 1}. {question.prompt}
                  </p>
                  <p className="text-sm text-muted">{chosen.length > 0 ? `Your answer: ${chosen.join(", ")}` : "You didn't answer this question."}</p>
                  {r.explanation && <p className="text-sm text-text">{r.explanation}</p>}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          {result.passed ? (
            <Button asChild>
              <Link href={continueHref}>{continueLabel}</Link>
            </Button>
          ) : canRetry ? (
            <Button onClick={startAttempt}>Try again</Button>
          ) : (
            <p className="text-sm text-muted">You&apos;ve used all {maxAttempts} attempts for this quiz.</p>
          )}
        </div>
      </section>
    );
  }

  const question: Question = questions[step];
  const last = step === questions.length - 1;
  const unanswered = questions.filter((q) => !answers[q.id]?.length).length;
  const setAnswer = (value: string[]) => setAnswers((a) => ({ ...a, [question.id]: value }));
  const selected = answers[question.id] ?? [];

  return (
    <section data-no-shortcuts aria-labelledby={promptId} className="flex max-w-[var(--measure)] flex-col gap-6">
      <p className="text-sm text-muted">
        {questions.length} questions. Pass mark {pass}%. {maxAttempts === 0 ? "Unlimited attempts" : `${maxAttempts} attempts`}.
      </p>
      <div className="flex flex-col gap-3">
        <p aria-live="polite" className="text-sm font-medium text-text">
          Question {step + 1} of {questions.length}
        </p>
        <ol aria-hidden="true" className="flex flex-wrap gap-2">
          {questions.map((q, i) => (
            <li key={q.id} className={`size-2 rounded-full ${i === step ? "bg-accent" : answers[q.id]?.length ? "bg-border-strong" : "bg-border"}`} />
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-4">
        <h2 id={promptId} ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-text focus:outline-none">
          {question.prompt}
        </h2>
        {question.kind === "multi" ? (
          <div role="group" aria-labelledby={promptId} className="flex flex-col gap-3">
            <p className="text-sm text-muted">Select all that apply</p>
            {question.options.map((option) => (
              <Checkbox
                key={option.id}
                label={option.text}
                checked={selected.includes(option.id)}
                onCheckedChange={(checked) =>
                  // Functional update: rapid clicks must build on the latest selection, not the last render's.
                  setAnswers((a) => {
                    const current = a[question.id] ?? [];
                    const next = checked === true ? [...new Set([...current, option.id])] : current.filter((id) => id !== option.id);
                    return { ...a, [question.id]: next };
                  })
                }
              />
            ))}
          </div>
        ) : (
          <RadioGroup aria-labelledby={promptId} value={selected[0] ?? ""} onValueChange={(value) => setAnswer([value])}>
            {question.options.map((option) => (
              <RadioGroupItem key={option.id} value={option.id} label={option.text} />
            ))}
          </RadioGroup>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={step === 0 || submitting} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        {last ? (
          <Button loading={submitting} onClick={() => (unanswered > 0 ? setConfirmOpen(true) : void submit())}>
            Submit answers
          </Button>
        ) : (
          <Button onClick={() => setStep(step + 1)}>Next question</Button>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent
          title="Submit with unanswered questions?"
          description={`You haven't answered ${unanswered} ${unanswered === 1 ? "question" : "questions"}. Those will count as incorrect.`}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary">Keep answering</Button>
              </DialogClose>
              <Button onClick={() => void submit()}>Submit anyway</Button>
            </>
          }
        />
      </Dialog>
    </section>
  );
}
