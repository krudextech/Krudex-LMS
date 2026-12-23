/* Runs learner Python with Pyodide (CPython compiled to WebAssembly), served from this site. */
import "/runner/harness.js";
import { loadPyodide } from "/runner/pyodide/pyodide.mjs";

const MAX_OUTPUT = 10000;
let output = "";
const print = (line) => {
  if (output.length < MAX_OUTPUT) output = (output + line + "\n").slice(0, MAX_OUTPUT);
};

const ready = (async () => {
  const [py, prelude] = await Promise.all([
    loadPyodide({ indexURL: "/runner/pyodide/", stdout: print, stderr: print }),
    fetch("/runner/prelude.py").then((r) => {
      if (!r.ok) throw new Error(`prelude.py: HTTP ${r.status}`);
      return r.text();
    }),
  ]);
  py.runPython(prelude);
  return py;
})();
ready.then(
  () => self.postMessage({ type: "ready" }),
  (err) => self.postMessage({ type: "load-error", error: String(err) }),
);

self.onmessage = async (event) => {
  const { code, exercise, tests } = event.data;
  const h = self.KrudexHarness;
  const py = await ready;
  output = "";
  const [fn, error] = py.globals.get("_krudex_load")(code, exercise.entry);
  if (error) {
    self.postMessage({ type: "compile-error", error });
    return;
  }
  const call = py.globals.get("_krudex_call");
  tests.forEach((test, index) => {
    output = "";
    self.postMessage({ type: "start", index });
    const started = performance.now();
    const res = JSON.parse(call(fn, JSON.stringify(test.args), JSON.stringify(exercise.argTypes), exercise.returnType));
    const ms = performance.now() - started;
    if (res.error === undefined && res.value === null && test.expected !== null) res.error = "Your function returned None. Add a return statement.";
    self.postMessage(
      res.error !== undefined
        ? { type: "result", index, pass: false, error: res.error, ms, output }
        : { type: "result", index, pass: h.matches(test.expected, res.value, exercise.compare), actual: res.value, ms, output },
    );
  });
  self.postMessage({ type: "done" });
};
