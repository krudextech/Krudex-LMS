// Runs every coding exercise's reference solution, in both languages, through the same harness and Python runtime the
// site uses, and checks that the untouched starter code does not pass. Run: pnpm check:exercises
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadPyodide } from "pyodide";
import { courses } from "./seed-data";

type Exercise = NonNullable<(typeof courses)[number]["modules"][number]["lessons"][number]["code"]>;
type Harness = {
  matches(expected: unknown, actual: unknown, mode: string): boolean;
  compileJavaScript(code: string, entry: string, print: (s: string) => void): (...args: unknown[]) => unknown;
  callJavaScript(fn: (...args: unknown[]) => unknown, exercise: Exercise, test: Exercise["tests"][number]): unknown;
};
const runner = new URL("../public/runner/", import.meta.url);
vm.runInThisContext(readFileSync(new URL("harness.js", runner), "utf8"));
const h = (globalThis as unknown as { KrudexHarness: Harness }).KrudexHarness;

const py = await loadPyodide();
py.runPython(readFileSync(new URL("prelude.py", runner), "utf8"));
const load = py.globals.get("_krudex_load");
const call = py.globals.get("_krudex_call");

/** Number of passed tests; the first failure goes to `why`. */
function runJs(code: string, ex: Exercise, why: string[]): number {
  let passed = 0;
  const fn = h.compileJavaScript(code, ex.entry, () => {});
  ex.tests.forEach((t, i) => {
    try {
      const actual = h.callJavaScript(fn, ex, t);
      if (h.matches(t.expected, actual, ex.compare)) passed++;
      else why.push(`javascript test ${i + 1}: expected ${JSON.stringify(t.expected)}, got ${JSON.stringify(actual)}`);
    } catch (err) {
      why.push(`javascript test ${i + 1}: ${err}`);
    }
  });
  return passed;
}
function runPy(code: string, ex: Exercise, why: string[]): number {
  let passed = 0;
  const [fn, error] = load(code, ex.entry);
  if (error) {
    why.push(`python: ${error}`);
    return 0;
  }
  ex.tests.forEach((t, i) => {
    const res = JSON.parse(call(fn, JSON.stringify(t.args), JSON.stringify(ex.argTypes), ex.returnType));
    if (res.error === undefined && h.matches(t.expected, res.value, ex.compare)) passed++;
    else why.push(`python test ${i + 1}: expected ${JSON.stringify(t.expected)}, got ${res.error ?? JSON.stringify(res.value)}`);
  });
  return passed;
}

let failures = 0;
let count = 0;
for (const course of courses) {
  for (const lesson of course.modules.flatMap((m) => m.lessons)) {
    if (!lesson.code) continue;
    count++;
    const ex = lesson.code;
    const why: string[] = [];
    if (ex.tests.length < 4) why.push("needs at least 4 tests");
    runJs(ex.solution.javascript, ex, why);
    runPy(ex.solution.python, ex, why);
    if (runJs(ex.starter.javascript, ex, []) === ex.tests.length) why.push("the empty JavaScript starter passes every test");
    if (runPy(ex.starter.python, ex, []) === ex.tests.length) why.push("the empty Python starter passes every test");
    if (why.length) {
      failures++;
      console.error(`FAIL ${lesson.key}\n  ${why.slice(0, 4).join("\n  ")}`);
    }
  }
}
console.log(`${count - failures} of ${count} exercises verified in JavaScript and Python.`);
process.exit(failures || !count ? 1 : 0);
