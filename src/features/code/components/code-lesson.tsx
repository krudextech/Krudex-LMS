"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleCheck, CircleX, ExternalLink, Lightbulb, Play, RotateCcw } from "lucide-react";
import { Badge, Button, Tabs, TabsContent, TabsList, TabsTrigger, useToast } from "@/components/ui";
import { getMediaUrl } from "@/features/media/actions";
import type { CodeExerciseData, CodeLanguage } from "@/features/learning/queries";
import { cn } from "@/lib/cn";
import { getSolution, saveCode } from "../actions";
import { CodeRunner, type RunOutcome } from "../runner";

const CodeEditor = dynamic(() => import("./code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <p role="status" className="p-4 text-sm text-muted">Loading the editor</p>,
});

const LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
];
const LANGUAGE_PREF = "krudex-code-language";
/** Tests shown to the learner as examples; the others appear only once they fail. */
const VISIBLE_TESTS = 3;
const AUTOSAVE_MS = 1_500;

const show = (value: unknown) => (value === undefined ? "nothing" : JSON.stringify(value));

type CodeLessonProps = {
  lessonId: string;
  data: CodeExerciseData;
  statement: ReactNode;
  canTrack: boolean;
  done: boolean;
  nextHref: string | null;
  onResult: (result: { completed: boolean; courseCompleted: boolean }) => void;
};

export function CodeLesson({ lessonId, data, statement, canTrack, done, nextHref, onResult }: CodeLessonProps) {
  const { toast } = useToast();
  const [language, setLanguage] = useState<CodeLanguage>(data.lastLanguage ?? "javascript");
  const [code, setCode] = useState<Record<CodeLanguage, string>>({
    javascript: data.drafts.javascript ?? data.starter.javascript,
    python: data.drafts.python ?? data.starter.python,
  });
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const runner = useRef<CodeRunner | null>(null);
  const unsaved = useRef<{ language: CodeLanguage; code: string } | null>(null);
  const saveFailureShown = useRef(false);

  useEffect(() => {
    const r = new CodeRunner();
    runner.current = r;
    return () => {
      r.dispose();
      runner.current = null;
    };
  }, []);

  // With no draft yet, open in the language used in the last exercise. Read after mount: the server doesn't know it.
  useEffect(() => {
    if (data.lastLanguage) return;
    if (window.localStorage.getItem(LANGUAGE_PREF) === "python") setLanguage("python"); // eslint-disable-line react-hooks/set-state-in-effect
  }, [data.lastLanguage]);

  useEffect(() => {
    runner.current?.warm(language);
  }, [language]);

  const flush = useCallback(async () => {
    const draft = unsaved.current;
    if (!canTrack || !draft) return;
    unsaved.current = null;
    const res = await saveCode({ lessonId, ...draft, solved: false });
    if (res.ok || saveFailureShown.current) return;
    saveFailureShown.current = true;
    toast({ title: "Your code isn't being saved", description: res.error.message, variant: "danger" });
  }, [canTrack, lessonId, toast]);

  useEffect(() => {
    if (!unsaved.current) return;
    const timer = setTimeout(() => void flush(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [code, flush]);

  // Leaving the lesson saves whatever the timer had not saved yet.
  useEffect(() => () => void flush(), [flush]);

  function edit(value: string) {
    if (value === code[language]) return;
    unsaved.current = { language, code: value };
    setCode((c) => ({ ...c, [language]: value }));
  }

  function switchLanguage(next: CodeLanguage) {
    if (next === language) return;
    void flush();
    window.localStorage.setItem(LANGUAGE_PREF, next);
    setLanguage(next);
    setOutcome(null);
  }

  async function run() {
    if (running || !runner.current) return;
    setRunning(true);
    const source = code[language];
    const result = await runner.current.run(language, source, data.exercise, data.tests);
    setOutcome(result);
    setRunning(false);
    const solved = result.kind === "done" && result.results.length === data.tests.length && result.results.every((r) => r.pass);
    if (!canTrack) return;
    unsaved.current = null;
    const saved = await saveCode({ lessonId, language, code: source, solved });
    if (!saved.ok) {
      toast({ title: solved ? "Solved, but it couldn't be saved" : "Couldn't save your code", description: saved.error.message, variant: "danger" });
    } else if (solved) {
      onResult({ completed: true, courseCompleted: saved.data.courseCompleted });
    }
  }

  return (
    <div className="@container">
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ProblemPane lessonId={lessonId} data={data} statement={statement} language={language} />

        <section aria-label="Code editor" className="flex min-w-0 flex-col gap-4">
          <div className="overflow-hidden rounded-card border border-border bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
              <div role="group" aria-label="Language" className="flex gap-1">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={language === l.id}
                    onClick={() => switchLanguage(l.id)}
                    className={cn("h-9 rounded-control px-3 text-sm font-medium", language === l.id ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-text")}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => edit(data.starter[language])} disabled={code[language] === data.starter[language]}>
                  <RotateCcw strokeWidth={1.5} aria-hidden="true" className="size-4" />
                  Start over
                </Button>
                <Button size="sm" loading={running} onClick={() => void run()}>
                  <Play strokeWidth={1.5} aria-hidden="true" className="size-4" />
                  Run tests
                </Button>
              </div>
            </div>
            <div className="h-96">
              <CodeEditor language={language} value={code[language]} onChange={edit} onRun={() => void run()} label="Your solution" />
            </div>
            <p className="border-t border-border px-4 py-2 text-xs text-muted">
              Ctrl or Cmd + Enter runs the tests. {canTrack ? "Your code is saved as you type." : "Enroll to save your code."} Press Esc, then Tab, to leave the editor.
            </p>
          </div>

          <Results outcome={outcome} running={running} language={language} tests={data.tests} />

          {done && (
            <div className="flex flex-wrap items-center gap-4">
              <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
                <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-5" />
                Exercise solved
              </p>
              {nextHref && (
                <Button asChild>
                  <Link href={nextHref}>Next lesson</Link>
                </Button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ProblemPane({ lessonId, data, statement, language }: Pick<CodeLessonProps, "lessonId" | "data" | "statement"> & { language: CodeLanguage }) {
  const [tab, setTab] = useState("problem");
  const { leetcode } = data;
  return (
    <Tabs value={tab} onValueChange={setTab} className="min-w-0">
      <TabsList aria-label="Exercise">
        <TabsTrigger value="problem">Problem</TabsTrigger>
        {data.videoLessonId && <TabsTrigger value="animation">Animation</TabsTrigger>}
        {data.hints.length > 0 && <TabsTrigger value="hints">Hints</TabsTrigger>}
        <TabsTrigger value="solution">Solution</TabsTrigger>
      </TabsList>
      <TabsContent value="problem" className="flex flex-col gap-6">
        {statement}
        <div className="flex flex-col gap-3">
          <h2 className="text-lg text-text">Examples</h2>
          {data.tests.slice(0, VISIBLE_TESTS).map((test, i) => (
            <dl key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-card border border-border bg-surface p-3 text-sm">
              <dt className="text-muted">Input</dt>
              <dd className="break-words font-mono text-text">{test.args.map(show).join(", ")}</dd>
              <dt className="text-muted">Output</dt>
              <dd className="break-words font-mono text-text">{show(test.expected)}</dd>
            </dl>
          ))}
        </div>
        {leetcode && (
          <a
            href={`https://leetcode.com/problems/${leetcode.slug}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 text-sm hover:border-border-strong"
          >
            <span className="min-w-0">
              <span className="block text-muted">Now submit it on LeetCode</span>
              <span className="block break-words font-medium text-text">
                {leetcode.number}. {leetcode.title}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge variant={leetcode.difficulty === "Easy" ? "success" : leetcode.difficulty === "Medium" ? "warning" : "danger"}>{leetcode.difficulty}</Badge>
              <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-4 text-muted" />
              <span className="sr-only">(opens in a new tab)</span>
            </span>
          </a>
        )}
      </TabsContent>
      {data.videoLessonId && (
        <TabsContent value="animation">
          <Animation videoLessonId={data.videoLessonId} />
        </TabsContent>
      )}
      <TabsContent value="hints">
        <Hints hints={data.hints} />
      </TabsContent>
      <TabsContent value="solution">
        <Solution lessonId={lessonId} language={language} />
      </TabsContent>
    </Tabs>
  );
}

function Animation({ videoLessonId }: { videoLessonId: string }) {
  const [state, setState] = useState<{ url: string } | { error: string } | null>(null);
  useEffect(() => {
    let live = true;
    getMediaUrl({ lessonId: videoLessonId }).then((res) => live && setState(res.ok ? { url: res.data.url } : { error: res.error.message }));
    return () => {
      live = false;
    };
  }, [videoLessonId]);
  if (state && "error" in state) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-video overflow-hidden rounded-card border border-border bg-surface-2">
        {state && <video src={state.url} controls playsInline preload="metadata" aria-label="Animation of the idea behind this exercise" className="size-full" />}
      </div>
      <p className="text-sm text-muted">The idea behind this module. Your exercise uses the same pattern on a different question.</p>
    </div>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  return (
    <div className="flex flex-col items-start gap-4">
      {shown === 0 && <p className="text-sm text-muted">Try for ten minutes first. Then open one hint at a time.</p>}
      <ol className="flex w-full flex-col gap-3" aria-live="polite">
        {hints.slice(0, shown).map((hint, i) => (
          <li key={i} className="flex gap-3 rounded-card border border-border bg-surface p-4 text-sm text-text">
            <Lightbulb strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-warning" />
            {hint}
          </li>
        ))}
      </ol>
      {shown < hints.length && (
        <Button variant="secondary" size="sm" onClick={() => setShown(shown + 1)}>
          Show hint {shown + 1} of {hints.length}
        </Button>
      )}
    </div>
  );
}

function Solution({ lessonId, language }: { lessonId: string; language: CodeLanguage }) {
  const [solution, setSolution] = useState<Record<CodeLanguage, string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  if (solution) {
    return (
      <pre tabIndex={0} aria-label="Solution" className="overflow-x-auto rounded-card border border-border bg-surface p-4 font-mono text-sm text-text">
        <code>{solution[language]}</code>
      </pre>
    );
  }
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-sm text-muted">Reading a solution feels like learning, but writing one is. If you look, close it afterwards and write it from memory.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button
        variant="secondary"
        size="sm"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          const res = await getSolution(lessonId);
          setLoading(false);
          if (res.ok) setSolution(res.data);
          else setError(res.error.message);
        }}
      >
        Show the solution
      </Button>
    </div>
  );
}

function Results({ outcome, running, language, tests }: { outcome: RunOutcome | null; running: boolean; language: CodeLanguage; tests: CodeExerciseData["tests"] }) {
  let content: ReactNode;
  if (running) {
    content = <p className="text-sm text-muted">{language === "python" ? "Running your code. The first Python run takes a few seconds to load." : "Running your code."}</p>;
  } else if (!outcome) {
    content = <p className="text-sm text-muted">Run the tests to see your results here.</p>;
  } else if (outcome.kind !== "done") {
    content = (
      <div className="rounded-card border border-danger bg-danger-soft p-4 text-sm text-text">
        <p className="font-medium">{outcome.kind === "compile-error" ? "Your code couldn't start" : `${language === "python" ? "Python" : "The code runner"} isn't available`}</p>
        <p className="mt-1 whitespace-pre-wrap break-words font-mono">{outcome.error}</p>
        {outcome.kind === "unavailable" && <p className="mt-1">Check your connection and run the tests again.</p>}
      </div>
    );
  } else {
    const passed = outcome.results.filter((r) => r.pass).length;
    const firstFailure = outcome.results.findIndex((r) => !r.pass);
    content = (
      <>
        <p className={cn("text-base font-medium", passed === tests.length ? "text-success" : "text-text")}>
          {passed === tests.length ? `All ${tests.length} tests passed` : `${passed} of ${tests.length} tests passed`}
        </p>
        <ul className="flex flex-col gap-2">
          {outcome.results.map((r, i) => {
            const Icon = r.pass ? CircleCheck : CircleX;
            return (
              <li key={i} className="rounded-card border border-border bg-surface">
                {/* The first failure starts open: it is the next thing to look at. */}
                <details open={i === firstFailure}>
                  <summary className="flex cursor-pointer items-center gap-2 p-3 text-sm font-medium text-text">
                    <Icon strokeWidth={1.5} aria-hidden="true" className={cn("size-5 shrink-0", r.pass ? "text-success" : "text-danger")} />
                    Test {i + 1} {r.pass ? "passed" : "failed"}
                    <span className="ml-auto text-xs font-normal text-muted">{r.ms < 1 ? "under 1 ms" : `${Math.round(r.ms)} ms`}</span>
                  </summary>
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-border p-3 text-sm">
                    <dt className="text-muted">Input</dt>
                    <dd className="break-words font-mono">{tests[i].args.map(show).join(", ")}</dd>
                    <dt className="text-muted">Expected</dt>
                    <dd className="break-words font-mono">{show(tests[i].expected)}</dd>
                    <dt className="text-muted">{r.error ? "Error" : "Got"}</dt>
                    <dd className={cn("whitespace-pre-wrap break-words font-mono", !r.pass && "text-danger")}>{r.error ?? show(r.actual)}</dd>
                    {r.output && (
                      <>
                        <dt className="text-muted">Printed</dt>
                        <dd className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words font-mono">{r.output}</dd>
                      </>
                    )}
                  </dl>
                </details>
              </li>
            );
          })}
        </ul>
      </>
    );
  }
  return (
    <div role="region" aria-label="Test results" aria-live="polite" className="flex flex-col gap-3">
      {content}
    </div>
  );
}
