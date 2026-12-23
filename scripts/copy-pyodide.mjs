// Copies the Python runtime from node_modules to public/runner/pyodide so the site serves it itself (no third-party CDN).
// Runs before dev and build; the copy is git-ignored.
import { copyFileSync, mkdirSync } from "node:fs";

const from = new URL("../node_modules/pyodide/", import.meta.url);
const to = new URL("../public/runner/pyodide/", import.meta.url);
mkdirSync(to, { recursive: true });
for (const file of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  copyFileSync(new URL(file, from), new URL(file, to));
}
