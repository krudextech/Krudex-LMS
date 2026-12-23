import type { SeedCode, SeedLesson, SeedQuestion } from "../../seed-data";
import { transcript } from "../../animations/transcript";

type Difficulty = NonNullable<SeedCode["leetcode"]>["difficulty"];
type Problem = {
  key: string;
  title: string;
  minutes: number;
  /** Our own statement. LeetCode's text is copyrighted, so exercises link to the matching problem instead of quoting it. */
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
  leetcode: [number: number, title: string, slug: string, difficulty: Difficulty];
};

const NODE_NOTE = {
  js: { list: "// ListNode: { val, next }", tree: "// TreeNode: { val, left, right }" },
  py: { list: "# ListNode: .val, .next", tree: "# TreeNode: .val, .left, .right" },
};

/** Builds the lessons of one module so every exercise points at that module's animation. */
export function moduleKit(prefix: string) {
  const videoKey = `dsa-${prefix}-video`;
  return {
    video: (title: string, isPreview = false): SeedLesson => ({
      key: videoKey,
      title,
      kind: "video",
      durationSec: 0, // the seed reads the real length from the file
      videoFile: `dsa-${prefix}.mp4`,
      isPreview,
      bodyMd: transcript(prefix),
    }),
    article: (title: string, minutes: number, bodyMd: string, isPreview = false): SeedLesson => ({
      key: `dsa-${prefix}-notes`,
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
        key: `dsa-${p.key}`,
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
          leetcode: { number: p.leetcode[0], title: p.leetcode[1], slug: p.leetcode[2], difficulty: p.leetcode[3] },
          videoLesson: videoKey,
        },
      };
    },
    quiz: (title: string, questions: SeedQuestion[]): SeedLesson => ({
      key: `dsa-${prefix}-quiz`,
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
