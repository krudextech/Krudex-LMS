import type { CodeExerciseData, CodeLanguage, CodeTest } from "@/features/learning/queries";

export type TestResult = { pass: boolean; actual?: unknown; error?: string; ms: number; output: string };
export type RunOutcome =
  | { kind: "done"; results: TestResult[] }
  /** The code never ran: a syntax error or a missing function. */
  | { kind: "compile-error"; error: string }
  | { kind: "unavailable"; error: string };

type WorkerMessage =
  | { type: "ready" }
  | { type: "load-error"; error: string }
  | { type: "compile-error"; error: string }
  | { type: "start"; index: number }
  | ({ type: "result"; index: number } & TestResult)
  | { type: "done" };

/** Per test. Python runs several times slower than JavaScript in the browser. */
const TIME_LIMIT_MS: Record<CodeLanguage, number> = { javascript: 3_000, python: 8_000 };
const LOAD_LIMIT_MS = 60_000;

/**
 * Runs learner code in a worker, away from the page. Each instance keeps one warm worker per language, because starting
 * Python takes a few seconds. Code that runs too long gets its worker killed and replaced on the next run.
 */
export class CodeRunner {
  private workers = new Map<CodeLanguage, { worker: Worker; ready: Promise<void> }>();

  /** Starts loading a language early. Failures surface when the code is run. */
  warm(language: CodeLanguage) {
    this.get(language).ready.catch(() => {});
  }

  private get(language: CodeLanguage) {
    const existing = this.workers.get(language);
    if (existing) return existing;
    const worker =
      language === "python" ? new Worker("/runner/python-worker.js", { type: "module" }) : new Worker("/runner/js-worker.js");
    const ready = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("It took too long to load.")), LOAD_LIMIT_MS);
      worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
        clearTimeout(timer);
        if (e.data.type === "ready") resolve();
        else if (e.data.type === "load-error") reject(new Error(e.data.error));
      };
      worker.onerror = () => {
        clearTimeout(timer);
        reject(new Error("It couldn't be loaded."));
      };
    });
    const entry = { worker, ready };
    this.workers.set(language, entry);
    return entry;
  }

  private kill(language: CodeLanguage) {
    this.workers.get(language)?.worker.terminate();
    this.workers.delete(language);
  }

  dispose() {
    for (const { worker } of this.workers.values()) worker.terminate();
    this.workers.clear();
  }

  async run(language: CodeLanguage, code: string, exercise: CodeExerciseData["exercise"], tests: CodeTest[]): Promise<RunOutcome> {
    const { worker, ready } = this.get(language);
    try {
      await ready;
    } catch (err) {
      this.kill(language);
      return { kind: "unavailable", error: err instanceof Error ? err.message : String(err) };
    }
    return new Promise((resolve) => {
      const results: TestResult[] = [];
      let timer: ReturnType<typeof setTimeout>;
      const arm = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          this.kill(language);
          results.push({ pass: false, ms: TIME_LIMIT_MS[language], output: "", error: `Stopped after ${TIME_LIMIT_MS[language] / 1000} seconds. Look for a loop that never ends, or a faster approach.` });
          resolve({ kind: "done", results });
        }, TIME_LIMIT_MS[language]);
      };
      const finish = (outcome: RunOutcome) => {
        clearTimeout(timer);
        resolve(outcome);
      };
      worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
        const m = e.data;
        if (m.type === "start") arm();
        else if (m.type === "result") results[m.index] = { pass: m.pass, actual: m.actual, error: m.error, ms: m.ms, output: m.output };
        else if (m.type === "compile-error") finish({ kind: "compile-error", error: m.error });
        else if (m.type === "done") finish({ kind: "done", results });
      };
      worker.onerror = (e) => {
        this.kill(language);
        finish({ kind: "compile-error", error: e.message || "Your code stopped the runner." });
      };
      arm();
      worker.postMessage({ code, exercise, tests });
    });
  }
}
