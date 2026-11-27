// Checks every foreground/background token pair in src/styles/tokens.css against WCAG AA, in both themes.
// Run: pnpm check:contrast  (exits 1 if any pair fails)
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`Selector not found in tokens.css: ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[m[1]] = m[2];
  return vars;
}

const light = block(":root {");
const dark = { ...light, ...block(':root[data-theme="dark"]') };

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]. 4.5 = body text, 3 = UI boundaries and focus rings.
const pairs: [string, string, number][] = [
  ...["bg", "surface", "surface-2"].flatMap((bg): [string, string, number][] => [
    ["text", bg, 4.5],
    ["text-muted", bg, 4.5],
    ["accent", bg, 4.5],
    ["danger", bg, 4.5],
    ["success", bg, 4.5],
    ["warning", bg, 4.5],
  ]),
  ["accent-fg", "accent", 4.5],
  ["accent-fg", "accent-hover", 4.5],
  ["accent", "accent-soft", 4.5],
  ["text", "accent-soft", 4.5],
  ["success", "success-soft", 4.5],
  ["warning", "warning-soft", 4.5],
  ["danger", "danger-soft", 4.5],
  ["border-strong", "surface", 3],
  ["border-strong", "bg", 3],
  ["accent", "bg", 3],
];

let failures = 0;
for (const [theme, vars] of [["light", light], ["dark", dark]] as const) {
  for (const [fg, bg, min] of pairs) {
    if (!vars[fg] || !vars[bg]) throw new Error(`Missing token --${!vars[fg] ? fg : bg} in ${theme} theme`);
    const ratio = contrast(vars[fg], vars[bg]);
    const ok = ratio >= min;
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${theme.padEnd(5)}  --${fg} on --${bg}  ${ratio.toFixed(2)} (min ${min})`);
  }
}

// Self-check of the formula against known WCAG values.
console.assert(Math.abs(contrast("#000000", "#ffffff") - 21) < 0.01, "contrast formula broken");

if (failures) {
  console.error(`\n${failures} pair(s) fail WCAG AA. Adjust src/styles/tokens.css.`);
  process.exit(1);
}
console.log("\nAll token pairs meet WCAG AA.");
