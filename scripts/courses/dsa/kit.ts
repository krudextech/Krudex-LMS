import { existsSync } from "node:fs";
import type { SeedCode, SeedLesson, SeedQuestion } from "../../seed-data";
import { transcript } from "../../animations/transcript";

type Problem = {
  key: string;
  title: string;
  minutes: number;
  /** Always in our own words. */
  statement: string;
  entry: string;
  /** Parameter names, used in the starter code. */
  params: string[];
  argTypes?: SeedCode["argTypes"];
  returnType?: SeedCode["returnType"];
  compare?: SeedCode["compare"];
  js: string;
  py: string;
  tests: [args: unknown[], expected: unknown][];
  hints: string[];
  difficulty: NonNullable<SeedCode["difficulty"]>;
};

const NODE_NOTE = {
  js: { list: "// ListNode: { val, next }", tree: "// TreeNode: { val, left, right }" },
  py: { list: "# ListNode: .val, .next", tree: "# TreeNode: .val, .left, .right" },
};

/** Builds the lessons of one module so every exercise points at that module's animation. */
export function moduleKit(prefix: string, course = "dsa") {
  const videoKey = `${course}-${prefix}-video`;
  return {
    video: (title: string, isPreview = false): SeedLesson => {
      const videoFile = `${course}-${prefix}.mp4`;
      const bodyMd = transcript(prefix);
      // Until its cartoon is recorded, the lesson is the same story to read.
      if (!existsSync(new URL(`../../sample-media/${videoFile}`, import.meta.url)))
        return {
          key: videoKey,
          title: title.replace(/^Watch: /, "Read: "),
          kind: "article",
          durationSec: 180,
          isPreview,
          bodyMd: bodyMd.replace("### What the video says", "### The story"),
        };
      return {
        key: videoKey,
        title,
        kind: "video",
        durationSec: 0, // the seed reads the real length from the file
        videoFile,
        isPreview,
        bodyMd,
      };
    },
    article: (title: string, minutes: number, bodyMd: string, isPreview = false): SeedLesson => ({
      key: `${course}-${prefix}-notes`,
      title,
      kind: "article",
      durationSec: minutes * 60,
      bodyMd: bodyMd.trim(),
      isPreview,
    }),
    problem: (p: Problem): SeedLesson => {
      const types = [...(p.argTypes ?? []), p.returnType ?? "json"];
      const note = (lang: "js" | "py") =>
        (["list", "tree"] as const).filter((t) => types.includes(t)).map((t) => `${NODE_NOTE[lang][t]}\n`).join("");
      return {
        key: `${course}-${p.key}`,
        title: p.title,
        kind: "code",
        durationSec: p.minutes * 60,
        bodyMd: p.statement.trim(),
        code: {
          entry: p.entry,
          argTypes: p.argTypes ?? p.params.map(() => "json"),
          returnType: p.returnType ?? "json",
          compare: p.compare ?? "exact",
          starter: {
            javascript: `${note("js")}function ${p.entry}(${p.params.join(", ")}) {\n  // Write your solution here\n\n}\n`,
            python: `${note("py")}def ${p.entry}(${p.params.join(", ")}):\n    # Write your solution here\n    pass\n`,
          },
          solution: { javascript: `${p.js.trim()}\n`, python: `${p.py.trim()}\n` },
          tests: p.tests.map(([args, expected]) => ({ args, expected })),
          hints: p.hints,
          difficulty: p.difficulty,
          videoLesson: videoKey,
        },
      };
    },
    quiz: (title: string, questions: SeedQuestion[]): SeedLesson => ({
      key: `${course}-${prefix}-quiz`,
      title,
      kind: "quiz",
      durationSec: questions.length * 60,
      passScore: 60,
      maxAttempts: 0,
      questions,
    }),
  };
}

/** Single-choice question; the first option given is the correct one and is moved to `at` so answers don't line up. */
export function pick(prompt: string, options: [string, string, string, string?], at: 0 | 1 | 2, explanation: string): SeedQuestion {
  const [right, ...wrong] = options.filter((o): o is string => o !== undefined);
  const texts = [...wrong.slice(0, at), right, ...wrong.slice(at)];
  const opts = texts.map((text, i) => ({ id: "abcd"[i], text }));
  return { prompt, kind: "single", options: opts, correct: ["abcd"[at]], explanation };
}

export const truth = (prompt: string, answer: boolean, explanation: string): SeedQuestion => ({
  prompt,
  kind: "true_false",
  options: [{ id: "true", text: "True" }, { id: "false", text: "False" }],
  correct: [String(answer)],
  explanation,
});
