"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { FlaskConical } from "lucide-react";
import { Button, Field, Input, Select, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from "@/components/ui";
import { CodeRunner } from "@/features/code/runner";
import type { CodeLanguage } from "@/features/learning/queries";
import type { Database } from "@/lib/database.types";
import { saveCodeExercise } from "../actions";
import { formatTests, parseTests, type CodeTestInput } from "../schemas";
import { SaveMessage } from "./save-message";
import { useSave, useUnsavedWarning } from "./use-save";

const CodeEditor = dynamic(() => import("@/features/code/components/code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-muted">Loading the editor</p>,
});

type ValueType = "json" | "list" | "tree";
type Compare = "exact" | "unordered" | "unordered_deep";
type Difficulty = "Easy" | "Medium" | "Hard";
type Sources = Record<CodeLanguage, string>;

const LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
];
const TYPE_LABEL: Record<ValueType, string> = { json: "Plain value (number, text, array)", list: "Linked list", tree: "Binary tree" };
const EMPTY_STARTER: Sources = { javascript: "function solve(items) {\n  \n}\n", python: "def solve(items):\n    pass\n" };
const MAX_ARGS = 8;

type Props = {
  lessonId: string;
  exercise: Database["public"]["Tables"]["code_exercises"]["Row"] | null;
  videoLessons: { id: string; title: string }[];
};

function initialState(exercise: Props["exercise"]) {
  const leetcode = exercise?.leetcode as { number: number; title: string; slug: string; difficulty: Difficulty } | null | undefined;
  return {
    entry: exercise?.entry ?? "solve",
    argTypes: (exercise?.arg_types ?? ["json"]) as ValueType[],
    returnType: (exercise?.return_type ?? "json") as ValueType,
    compare: (exercise?.compare ?? "exact") as Compare,
    starter: (exercise?.starter as Sources | undefined) ?? EMPTY_STARTER,
    solution: (exercise?.solution as Sources | undefined) ?? EMPTY_STARTER,
    tests: exercise ? formatTests(exercise.tests as CodeTestInput[]) : "",
    hints: exercise?.hints.join("\n") ?? "",
    hasLeetcode: Boolean(leetcode),
    leetcode: { number: String(leetcode?.number ?? ""), title: leetcode?.title ?? "", slug: leetcode?.slug ?? "", difficulty: leetcode?.difficulty ?? ("Easy" as Difficulty) },
    videoLessonId: exercise?.video_lesson_id ?? "",
  };
}

export function CodeExerciseForm({ lessonId, exercise, videoLessons }: Props) {
  const [form, setForm] = useState(() => initialState(exercise));
  const [saved, setSaved] = useState(form);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [checking, setChecking] = useState(false);
  const [check, setCheck] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const runner = useRef<CodeRunner | null>(null);
  const { pending, status, run, clear } = useSave();
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);

  useEffect(
    () => () => {
      runner.current?.dispose();
      runner.current = null;
    },
    [],
  );

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    clear();
    setForm((f) => ({ ...f, [key]: value }));
  };

  async function checkSolutions() {
    const parsed = parseTests(form.tests);
    if (!parsed.ok) {
      setErrors({ tests: [parsed.error] });
      return;
    }
    setErrors({});
    setCheck(null);
    setChecking(true);
    runner.current ??= new CodeRunner();
    const lines: string[] = [];
    let allPass = true;
    for (const { id, label } of LANGUAGES) {
      const outcome = await runner.current.run(id, form.solution[id], form, parsed.tests);
      if (outcome.kind !== "done") {
        allPass = false;
        lines.push(`${label}: ${outcome.error}`);
        continue;
      }
      const failed = outcome.results.findIndex((r) => !r.pass);
      if (failed < 0) lines.push(`${label}: all ${parsed.tests.length} tests passed.`);
      else {
        allPass = false;
        const r = outcome.results[failed];
        lines.push(`${label}: test ${failed + 1} failed. ${r.error ?? `Expected ${JSON.stringify(parsed.tests[failed].expected)}, got ${JSON.stringify(r.actual)}.`}`);
      }
    }
    setChecking(false);
    setCheck({ ok: allPass, lines });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const snapshot = form;
    const { hasLeetcode, leetcode, videoLessonId, ...rest } = form;
    const res = await run(() => saveCodeExercise({ lessonId, ...rest, leetcode: hasLeetcode ? leetcode : null, videoLessonId: videoLessonId || null }), {
      inline: true,
      success: "Exercise saved.",
    });
    setErrors(res.ok ? {} : (res.error.fieldErrors ?? {}));
    if (res.ok) setSaved(snapshot);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Function name" required error={errors.entry?.[0]} hint="The tests call this name in both languages.">
          <Input value={form.entry} onChange={(e) => set("entry", e.target.value)} maxLength={60} className="font-mono" />
        </Field>
        <Field label="How to compare results" hint="Pick any order when several orders are correct.">
          <Select value={form.compare} onChange={(e) => set("compare", e.target.value as Compare)}>
            <option value="exact">Exactly equal</option>
            <option value="unordered">Same items, any order</option>
            <option value="unordered_deep">Same groups, any order inside and out</option>
          </Select>
        </Field>
        <Field label="Number of arguments">
          <Select
            value={String(form.argTypes.length)}
            onChange={(e) => set("argTypes", Array.from({ length: Number(e.target.value) }, (_, i) => form.argTypes[i] ?? "json"))}
          >
            {Array.from({ length: MAX_ARGS + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Returns">
          <Select value={form.returnType} onChange={(e) => set("returnType", e.target.value as ValueType)}>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {form.argTypes.map((type, i) => (
          <Field key={i} label={`Argument ${i + 1}`}>
            <Select value={type} onChange={(e) => set("argTypes", form.argTypes.map((t, k) => (k === i ? (e.target.value as ValueType) : t)))}>
              {Object.entries(TYPE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </div>

      {(["starter", "solution"] as const).map((part) => (
        <Tabs key={part} defaultValue="javascript">
          <h3 className="text-base font-semibold">{part === "starter" ? "Starter code" : "Solution"}</h3>
          <p className="text-sm text-muted">{part === "starter" ? "What learners see when they open the exercise." : "Learners can open this after they try."}</p>
          <TabsList aria-label={part === "starter" ? "Starter code language" : "Solution language"}>
            {LANGUAGES.map((l) => (
              <TabsTrigger key={l.id} value={l.id}>
                {l.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {LANGUAGES.map((l) => (
            <TabsContent key={l.id} value={l.id}>
              <div className="h-64 overflow-hidden rounded-card border border-border">
                <CodeEditor
                  language={l.id}
                  value={form[part][l.id]}
                  onChange={(value) => setForm((f) => ({ ...f, [part]: { ...f[part], [l.id]: value } }))}
                  onRun={() => void checkSolutions()}
                  label={`${l.label} ${part === "starter" ? "starter code" : "solution"}`}
                />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      ))}

      <Field
        label="Tests"
        required
        error={errors.tests?.[0]}
        hint="One per line: [arguments] => expected result, as JSON. Example: [[2, 7, 11], 9] => [0, 1]. Lists and trees are written as arrays."
      >
        <Textarea value={form.tests} onChange={(e) => set("tests", e.target.value)} className="min-h-40 font-mono text-sm" spellCheck={false} />
      </Field>
      <Field label="Hints" error={errors.hints?.[0]} hint="One per line, from a small nudge to almost the answer. Learners open them one at a time.">
        <Textarea value={form.hints} onChange={(e) => set("hints", e.target.value)} className="min-h-24" />
      </Field>
      <Field label="Animation" hint="A video lesson of this course to show beside the editor." className="sm:max-w-md">
        <Select value={form.videoLessonId} onChange={(e) => set("videoLessonId", e.target.value)}>
          <option value="">None</option>
          {videoLessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </Select>
      </Field>

      <div className="flex flex-col gap-4">
        <Switch label="Link to a matching LeetCode problem" checked={form.hasLeetcode} onCheckedChange={(v) => set("hasLeetcode", v)} />
        {form.hasLeetcode && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Problem number">
              <Input inputMode="numeric" value={form.leetcode.number} onChange={(e) => set("leetcode", { ...form.leetcode, number: e.target.value })} />
            </Field>
            <Field label="Problem title">
              <Input value={form.leetcode.title} onChange={(e) => set("leetcode", { ...form.leetcode, title: e.target.value })} />
            </Field>
            <Field label="Address ending" hint="For leetcode.com/problems/two-sum, enter two-sum.">
              <Input value={form.leetcode.slug} onChange={(e) => set("leetcode", { ...form.leetcode, slug: e.target.value })} />
            </Field>
            <Field label="Difficulty">
              <Select value={form.leetcode.difficulty} onChange={(e) => set("leetcode", { ...form.leetcode, difficulty: e.target.value as Difficulty })}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </Select>
            </Field>
            {errors.leetcode && <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{errors.leetcode[0]}</p>}
          </div>
        )}
      </div>

      <div aria-live="polite">
        {check && (
          <ul className={`flex flex-col gap-1 rounded-card border p-4 text-sm text-text ${check.ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft"}`}>
            {check.lines.map((line) => (
              <li key={line} className="whitespace-pre-wrap break-words">
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending}>
          Save exercise
        </Button>
        <Button type="button" variant="secondary" loading={checking} onClick={() => void checkSolutions()}>
          <FlaskConical strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Check both solutions
        </Button>
        <SaveMessage status={status} dirty={dirty && !pending} />
      </div>
    </form>
  );
}
