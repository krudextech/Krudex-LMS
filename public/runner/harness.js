/*
 * Runs a learner's solution against an exercise's tests. Shared by both browser workers and by
 * scripts/verify-exercises.mts, so an exercise is checked with exactly the code that grades it.
 */
(function (root) {
  "use strict";

  class ListNode {
    constructor(val = 0, next = null) {
      this.val = val;
      this.next = next;
    }
  }
  class TreeNode {
    constructor(val = 0, left = null, right = null) {
      this.val = val;
      this.left = left;
      this.right = right;
    }
  }

  const MAX_NODES = 20000;

  function toList(values) {
    const head = new ListNode();
    let tail = head;
    for (const v of values) tail = tail.next = new ListNode(v);
    return head.next;
  }
  function fromList(node) {
    const out = [];
    for (let n = node; n; n = n.next) {
      out.push(n.val);
      if (out.length > MAX_NODES) throw new Error("The returned list never ends. Check for a cycle.");
    }
    return out;
  }
  // Trees are written level by level with null for a missing child, as LeetCode does.
  function toTree(values) {
    if (!values.length || values[0] === null) return null;
    const rootNode = new TreeNode(values[0]);
    const queue = [rootNode];
    let i = 1;
    for (let q = 0; q < queue.length && i < values.length; q++) {
      for (const side of ["left", "right"]) {
        if (i >= values.length) break;
        const v = values[i++];
        if (v !== null) queue.push((queue[q][side] = new TreeNode(v)));
      }
    }
    return rootNode;
  }
  function fromTree(node) {
    const out = [];
    const queue = [node];
    for (let q = 0; q < queue.length; q++) {
      const n = queue[q];
      out.push(n ? n.val : null);
      if (n) queue.push(n.left ?? null, n.right ?? null);
      if (out.length > MAX_NODES) throw new Error("The returned tree never ends. Check for a cycle.");
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  }

  const encode = { json: (v) => v, list: toList, tree: toTree };
  const decode = { json: (v) => v, list: fromList, tree: fromTree };

  const byJson = (a, b) => {
    const x = JSON.stringify(a);
    const y = JSON.stringify(b);
    return x < y ? -1 : x > y ? 1 : 0;
  };
  function normalize(value, mode) {
    if (!Array.isArray(value) || mode === "exact") return value;
    const items = mode === "unordered_deep" ? value.map((v) => (Array.isArray(v) ? [...v].sort(byJson) : v)) : [...value];
    return items.sort(byJson);
  }
  function equal(a, b) {
    if (typeof a === "number" && typeof b === "number") return Object.is(a, b) || a === b || Math.abs(a - b) < 1e-9;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
    return JSON.stringify(a) === JSON.stringify(b);
  }
  const matches = (expected, actual, mode) => equal(normalize(expected, mode), normalize(actual, mode));

  const clone = (v) => JSON.parse(JSON.stringify(v));

  function describeError(err) {
    if (err instanceof Error) return `${err.name}: ${err.message}`;
    return String(err);
  }

  /** Compiles JavaScript source and returns the entry function. `print` receives console output. */
  function compileJavaScript(code, entry, print) {
    const show = (...parts) => print(parts.map((p) => (typeof p === "string" ? p : safeStringify(p))).join(" "));
    const fakeConsole = { log: show, info: show, warn: show, error: show, debug: show };
    // The exercise's whole purpose is to run the learner's own code; it happens inside a locked-down worker.
    const make = new Function("ListNode", "TreeNode", "console", `"use strict";\n${code}\n;return typeof ${entry} === "function" ? ${entry} : null;`);
    const fn = make(ListNode, TreeNode, fakeConsole);
    if (!fn) throw new Error(`Define a function named ${entry}.`);
    return fn;
  }
  function safeStringify(v) {
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      return String(v);
    }
  }

  /** Runs one test with a compiled JavaScript function. Returns the JSON-ready result. */
  function callJavaScript(fn, exercise, test) {
    const args = clone(test.args).map((a, i) => encode[exercise.argTypes[i] ?? "json"](a));
    const raw = fn(...args);
    if (raw === undefined) throw new Error("Your function returned nothing. Add a return statement.");
    return clone(decode[exercise.returnType](raw));
  }

  root.KrudexHarness = { matches, compileJavaScript, callJavaScript, describeError };
})(typeof self !== "undefined" ? self : globalThis);
