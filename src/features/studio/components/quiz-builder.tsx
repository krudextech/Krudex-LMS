"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { Button, Card, Checkbox, Field, IconButton, Input, RadioGroup, RadioGroupItem, Select, Textarea } from "@/components/ui";
import { saveQuiz } from "../actions";
import type { QuizQuestionData } from "../queries";
import { SaveMessage } from "./save-message";
import { useSave, useUnsavedWarning } from "./use-save";

type Kind = QuizQuestionData["kind"];
type Opt = { id: string; text: string };
type Q = { key: string; prompt: string; kind: Kind; options: Opt[]; correct: string[]; explanation: string };

const KIND_LABEL: Record<Kind, string> = { single: "Single choice", multi: "Multiple choice", true_false: "True or false" };
const TRUE_FALSE: Opt[] = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
];
const MAX_OPTIONS = 8;
const MAX_QUESTIONS = 30;

/** Existing ids are kept so learners' past answers still line up; a new option takes the first unused letter. */
function nextOptionId(options: Opt[]) {
  const used = new Set(options.map((o) => o.id));
  for (let i = 0; i < 26; i++) {
    const id = String.fromCharCode(97 + i);
    if (!used.has(id)) return id;
  }
  return `o${options.length + 1}`;
}

const blankOptions = (): Opt[] => [
  { id: "a", text: "" },
  { id: "b", text: "" },
];

/** Mirrors quizSchema (and the one-correct-answer rule in save_quiz) so mistakes show before the round trip. */
function validate(passScore: string, maxAttempts: string, qs: Q[]) {
  const wholeIn = (v: string, min: number, max: number) => v.trim() !== "" && Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max;
  const perQuestion: Record<string, string[]> = {};
  let count = 0;
  const pass = wholeIn(passScore, 0, 100) ? undefined : "Use a whole number from 0 to 100.";
  const attempts = wholeIn(maxAttempts, 0, 20) ? undefined : "Use a whole number from 0 to 20. 0 means unlimited.";
  if (pass) count++;
  if (attempts) count++;
  const list = qs.length === 0 ? "Add at least one question." : qs.length > MAX_QUESTIONS ? `Use at most ${MAX_QUESTIONS} questions.` : undefined;
  if (list) count++;

  for (const q of qs) {
    const errs: string[] = [];
    if (!q.prompt.trim()) errs.push("Write the question.");
    else if (q.prompt.trim().length > 2000) errs.push("Keep the question under 2,000 characters.");
    if (q.options.length < 2) errs.push("Add at least 2 options.");
    if (q.options.some((o) => !o.text.trim())) errs.push("Options can't be empty.");
    if (q.options.some((o) => o.text.trim().length > 500)) errs.push("Keep each option under 500 characters.");
    if (q.correct.length === 0) errs.push(q.kind === "multi" ? "Mark at least one correct answer." : "Mark the correct answer.");
    else if (q.kind !== "multi" && q.correct.length !== 1) errs.push("Mark exactly one correct answer.");
    if (q.explanation.trim().length > 2000) errs.push("Keep the explanation under 2,000 characters.");
    perQuestion[q.key] = errs;
    count += errs.length;
  }
  return { pass, attempts, list, perQuestion, count };
}

type Props = { lessonId: string; passScore: number; maxAttempts: number; questions: QuizQuestionData[] };

export function QuizBuilder({ lessonId, passScore: initialPass, maxAttempts: initialAttempts, questions: initialQuestions }: Props) {
  const counter = useRef(0);
  const [passScore, setPassScore] = useState(String(initialPass));
  const [maxAttempts, setMaxAttempts] = useState(String(initialAttempts));
  const [qs, setQs] = useState<Q[]>(() => initialQuestions.map((q) => ({ ...q, key: q.id })));
  const [showErrors, setShowErrors] = useState(false);
  const { pending, status, run, clear } = useSave();

  const snapshot = JSON.stringify([passScore, maxAttempts, qs.map((q) => [q.prompt, q.kind, q.options, q.correct, q.explanation])]);
  const [saved, setSaved] = useState(snapshot);
  const dirty = snapshot !== saved;
  useUnsavedWarning(dirty);
  const v = validate(passScore, maxAttempts, qs);

  const newKey = () => `new-${++counter.current}`;
  const edit = (key: string, fn: (q: Q) => Q) => setQs((prev) => prev.map((q) => (q.key === key ? fn(q) : q)));
  const move = (index: number, dir: -1 | 1) =>
    setQs((prev) => {
      const next = [...prev];
      [next[index], next[index + dir]] = [next[index + dir], next[index]];
      return next;
    });

  function changeKind(q: Q, kind: Kind): Q {
    if (kind === q.kind) return q;
    if (kind === "true_false") return { ...q, kind, options: TRUE_FALSE, correct: [] };
    if (q.kind === "true_false") return { ...q, kind, options: blankOptions(), correct: [] };
    return { ...q, kind, correct: kind === "single" ? q.correct.slice(0, 1) : q.correct };
  }

  async function save() {
    clear();
    setShowErrors(true);
    if (v.count > 0) return;
    const sent = snapshot;
    const res = await run(
      () =>
        saveQuiz({
          lessonId,
          passScore: Number(passScore),
          maxAttempts: Number(maxAttempts),
          questions: qs.map((q) => ({
            prompt: q.prompt.trim(),
            kind: q.kind,
            options: q.options.map((o) => ({ id: o.id, text: o.text.trim() })),
            correct: q.correct,
            explanation: q.explanation.trim(),
          })),
        }),
      { inline: true, success: "Quiz saved." },
    );
    if (res.ok) setSaved(sent);
  }

  const problemNote = showErrors && v.count > 0 ? `Fix ${v.count} ${v.count === 1 ? "problem" : "problems"} below, then save again.` : null;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Pass mark (%)" error={showErrors ? v.pass : undefined} hint="The score a learner needs to pass, 0 to 100.">
          <Input type="number" inputMode="numeric" min={0} max={100} value={passScore} onChange={(e) => setPassScore(e.target.value)} />
        </Field>
        <Field label="Maximum attempts" error={showErrors ? v.attempts : undefined} hint="0 means learners can retry without limit.">
          <Input type="number" inputMode="numeric" min={0} max={20} value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
        </Field>
      </div>

      {qs.length === 0 && (
        <p className="rounded-card border border-dashed border-border-strong p-6 text-sm text-muted">
          No questions yet. Add the first one below. Learners answer one question at a time.
        </p>
      )}
      {showErrors && v.list && (
        <p role="alert" className="text-sm font-medium text-danger">
          {v.list}
        </p>
      )}

      <ol className="flex flex-col gap-4">
        {qs.map((q, i) => (
          <li key={q.key}>
            <QuestionCard
              q={q}
              index={i}
              count={qs.length}
              errors={showErrors ? v.perQuestion[q.key] : []}
              onChange={(fn) => edit(q.key, fn)}
              onKind={(kind) => edit(q.key, (x) => changeKind(x, kind))}
              onMove={(dir) => move(i, dir)}
              onDuplicate={() =>
                setQs((prev) => {
                  const copy: Q = { ...q, key: newKey(), options: q.options.map((o) => ({ ...o })), correct: [...q.correct] };
                  return [...prev.slice(0, i + 1), copy, ...prev.slice(i + 1)];
                })
              }
              onDelete={() => setQs((prev) => prev.filter((x) => x.key !== q.key))}
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={qs.length >= MAX_QUESTIONS}
          onClick={() => setQs((prev) => [...prev, { key: newKey(), prompt: "", kind: "single", options: blankOptions(), correct: [], explanation: "" }])}
        >
          <Plus strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Add question
        </Button>
        <Button onClick={save} loading={pending}>
          Save quiz
        </Button>
        <SaveMessage status={status} dirty={dirty && !pending} />
      </div>
      <p aria-live="polite" className="text-sm font-medium text-danger empty:hidden">
        {problemNote}
      </p>
    </div>
  );
}

type CardProps = {
  q: Q;
  index: number;
  count: number;
  errors: string[];
  onChange: (fn: (q: Q) => Q) => void;
  onKind: (kind: Kind) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

function QuestionCard({ q, index, count, errors, onChange, onKind, onMove, onDuplicate, onDelete }: CardProps) {
  const n = index + 1;
  const fixed = q.kind === "true_false";
  const setText = (id: string, text: string) => onChange((x) => ({ ...x, options: x.options.map((o) => (o.id === id ? { ...o, text } : o)) }));
  const mark = (id: string, on = true) =>
    onChange((x) => ({ ...x, correct: x.kind === "multi" ? (on ? [...new Set([...x.correct, id])] : x.correct.filter((c) => c !== id)) : [id] }));
  const addOption = () => onChange((x) => ({ ...x, options: [...x.options, { id: nextOptionId(x.options), text: "" }] }));
  const removeOption = (id: string) => onChange((x) => ({ ...x, options: x.options.filter((o) => o.id !== id), correct: x.correct.filter((c) => c !== id) }));
  const moveOption = (i: number, dir: -1 | 1) =>
    onChange((x) => {
      const options = [...x.options];
      [options[i], options[i + dir]] = [options[i + dir], options[i]];
      return { ...x, options };
    });

  const optionRow = (o: Opt, i: number) => {
    const control =
      q.kind === "multi" ? (
        <Checkbox
          className="mt-0"
          checked={q.correct.includes(o.id)}
          onCheckedChange={(on) => mark(o.id, on === true)}
          label={<span className="sr-only">Mark answer {i + 1} as correct</span>}
        />
      ) : (
        <RadioGroupItem className="mt-0" value={o.id} label={<span className="sr-only">Mark answer {i + 1} as correct</span>} />
      );
    return (
      <div key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {control}
        {fixed ? (
          <span className="min-w-0 flex-1 text-base text-text">{o.text}</span>
        ) : (
          <>
            <Input
              aria-label={`Answer ${i + 1} text`}
              aria-invalid={!o.text.trim() && errors.length > 0 ? true : undefined}
              value={o.text}
              maxLength={500}
              onChange={(e) => setText(o.id, e.target.value)}
              className="min-w-0 flex-1 basis-40"
            />
            <div className="ml-auto flex items-center">
              <IconButton size="sm" label={`Move answer ${i + 1} up`} disabled={i === 0} onClick={() => moveOption(i, -1)}>
                <ArrowUp strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </IconButton>
              <IconButton size="sm" label={`Move answer ${i + 1} down`} disabled={i === q.options.length - 1} onClick={() => moveOption(i, 1)}>
                <ArrowDown strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </IconButton>
              <IconButton size="sm" label={`Remove answer ${i + 1}`} disabled={q.options.length <= 2} onClick={() => removeOption(o.id)}>
                <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </IconButton>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <Card as="article" aria-labelledby={`q-${q.key}`} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={`q-${q.key}`} className="mr-auto text-lg">
          Question {n}
        </h3>
        <div className="flex items-center">
          <IconButton size="sm" label={`Move question ${n} up`} disabled={index === 0} onClick={() => onMove(-1)}>
            <ArrowUp strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </IconButton>
          <IconButton size="sm" label={`Move question ${n} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
            <ArrowDown strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </IconButton>
          <IconButton size="sm" label={`Duplicate question ${n}`} disabled={count >= MAX_QUESTIONS} onClick={onDuplicate}>
            <Copy strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </IconButton>
          <IconButton size="sm" label={`Delete question ${n}`} onClick={onDelete}>
            <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
      </div>

      <Field label="Question" required>
        <Textarea value={q.prompt} maxLength={2000} onChange={(e) => onChange((x) => ({ ...x, prompt: e.target.value }))} className="min-h-20" />
      </Field>
      <Field label="Type" className="sm:max-w-60">
        <Select value={q.kind} onChange={(e) => onKind(e.target.value as Kind)}>
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </Select>
      </Field>

      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="text-sm font-medium text-text">Answers</legend>
        <p className="text-sm text-muted">{q.kind === "multi" ? "Tick every correct answer." : "Select the one correct answer."}</p>
        {q.kind === "multi" ? (
          <div className="flex flex-col gap-3">{q.options.map(optionRow)}</div>
        ) : (
          <RadioGroup aria-label={`Correct answer for question ${n}`} value={q.correct[0] ?? ""} onValueChange={(id) => mark(id)}>
            {q.options.map(optionRow)}
          </RadioGroup>
        )}
        {!fixed && (
          <div>
            <Button variant="ghost" size="sm" disabled={q.options.length >= MAX_OPTIONS} onClick={addOption}>
              <Plus strokeWidth={1.5} aria-hidden="true" className="size-4" />
              Add answer
            </Button>
          </div>
        )}
      </fieldset>

      <Field label="Explanation (optional)" hint="Shown to learners after they answer. Say why the right answer is right.">
        <Textarea value={q.explanation} maxLength={2000} onChange={(e) => onChange((x) => ({ ...x, explanation: e.target.value }))} className="min-h-20" />
      </Field>

      {errors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 text-sm font-medium text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}
