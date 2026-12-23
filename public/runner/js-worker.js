/* Runs learner JavaScript. The page terminates this worker when it runs too long. */
importScripts("/runner/harness.js");

const MAX_OUTPUT = 10000;

self.onmessage = (event) => {
  const { code, exercise, tests } = event.data;
  const h = self.KrudexHarness;
  let output = "";
  const print = (line) => {
    if (output.length < MAX_OUTPUT) output = (output + line + "\n").slice(0, MAX_OUTPUT);
  };
  let fn;
  try {
    fn = h.compileJavaScript(code, exercise.entry, print);
  } catch (err) {
    self.postMessage({ type: "compile-error", error: h.describeError(err) });
    return;
  }
  tests.forEach((test, index) => {
    output = "";
    self.postMessage({ type: "start", index });
    const started = performance.now();
    try {
      const actual = h.callJavaScript(fn, exercise, test);
      const ms = performance.now() - started;
      self.postMessage({ type: "result", index, pass: h.matches(test.expected, actual, exercise.compare), actual, ms, output });
    } catch (err) {
      self.postMessage({ type: "result", index, pass: false, error: h.describeError(err), ms: performance.now() - started, output });
    }
  });
  self.postMessage({ type: "done" });
};
self.postMessage({ type: "ready" });
