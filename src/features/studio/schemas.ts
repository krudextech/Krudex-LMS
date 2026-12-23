import { z } from "zod";

export const LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const LESSON_KINDS = ["video", "article", "quiz", "code", "assignment"] as const;

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");

export const newCourseSchema = z.object({
  title: z.string().trim().min(3, "Use at least 3 characters.").max(120, "Keep the title under 120 characters."),
  categoryId: z.uuid("Pick a category."),
  level: z.enum(LEVELS),
});

export const courseSettingsSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(3, "Use at least 3 characters.").max(120, "Keep the title under 120 characters."),
  slug: z
    .string()
    .trim()
    .max(80, "Keep the URL under 80 characters.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens, like intro-to-sql."),
  subtitle: z.string().trim().max(200, "Keep the subtitle under 200 characters.").optional().default(""),
  summary: z.string().trim().max(5000, "Keep the summary under 5,000 characters.").optional().default(""),
  /** One outcome per line in the form. */
  outcomes: z
    .string()
    .optional()
    .default("")
    .transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(200, "Keep each outcome under 200 characters.")).max(12, "List at most 12 outcomes.")),
  categoryId: z.uuid("Pick a category."),
  level: z.enum(LEVELS),
});

export const moduleSchema = z.object({
  courseId: z.uuid(),
  id: z.uuid().optional(),
  title: z.string().trim().min(1, "Give the module a title.").max(120, "Keep the title under 120 characters."),
});

export const lessonSchema = z.object({
  courseId: z.uuid(),
  moduleId: z.uuid(),
  id: z.uuid().optional(),
  title: z.string().trim().min(1, "Give the lesson a title.").max(120, "Keep the title under 120 characters."),
  kind: z.enum(LESSON_KINDS),
  durationMin: z.coerce.number().int().min(0).max(600).optional(),
  isPreview: z.boolean().optional(),
  /** Assignments only: days after enrolling. Null means no due date. */
  dueAfterDays: z.coerce.number().int("Use whole days.").min(1, "Use 1 to 365 days.").max(365, "Use 1 to 365 days.").nullable().optional(),
});

export const lessonContentSchema = z.object({
  lessonId: z.uuid(),
  bodyMd: z.string().max(100000, "This text is too long (100,000 characters max).").optional(),
  videoUrl: z
    .string()
    .trim()
    .refine((s) => s === "" || /^https:\/\//.test(s), "Use a full https:// link.")
    .optional(),
});

export const quizSchema = z.object({
  lessonId: z.uuid(),
  passScore: z.number().int().min(0).max(100),
  maxAttempts: z.number().int().min(0).max(20),
  questions: z
    .array(
      z.object({
        prompt: z.string().trim().min(1, "Write the question.").max(2000),
        kind: z.enum(["single", "multi", "true_false"]),
        options: z.array(z.object({ id: z.string().min(1).max(20), text: z.string().trim().min(1, "Options can't be empty.").max(500) })).min(2, "Add at least 2 options.").max(8, "Use at most 8 options."),
        correct: z.array(z.string()).min(1, "Mark the correct answer."),
        explanation: z.string().trim().max(2000).optional().default(""),
      }),
    )
    .min(1, "Add at least one question.")
    .max(30, "Use at most 30 questions."),
});

export type CodeTestInput = { args: unknown[]; expected: unknown };

/** One test per line: `[arguments] => expected`, both JSON. Example: `[[2, 7, 11], 9] => [0, 1]`. */
export function parseTests(text: string): { ok: true; tests: CodeTestInput[] } | { ok: false; error: string } {
  const tests: CodeTestInput[] = [];
  const lines = text.split("\n").map((l) => l.trim());
  for (const [i, line] of lines.entries()) {
    if (!line) continue;
    const at = line.lastIndexOf("=>");
    if (at < 0) return { ok: false, error: `Line ${i + 1}: put => between the arguments and the expected result.` };
    try {
      const args: unknown = JSON.parse(line.slice(0, at));
      const expected: unknown = JSON.parse(line.slice(at + 2));
      if (!Array.isArray(args)) return { ok: false, error: `Line ${i + 1}: wrap the arguments in [ ], even when there is only one.` };
      tests.push({ args, expected });
    } catch {
      return { ok: false, error: `Line ${i + 1}: this isn't valid JSON. Use double quotes around text.` };
    }
  }
  if (tests.length === 0) return { ok: false, error: "Add at least one test." };
  if (tests.length > 50) return { ok: false, error: "Use at most 50 tests." };
  return { ok: true, tests };
}
export const formatTests = (tests: CodeTestInput[]) => tests.map((t) => `${JSON.stringify(t.args)} => ${JSON.stringify(t.expected)}`).join("\n");

const VALUE_TYPES = ["json", "list", "tree"] as const;
const source = z.string().max(20000, "Keep the code under 20,000 characters.");
export const codeExerciseSchema = z.object({
  lessonId: z.uuid(),
  entry: z.string().trim().regex(/^[A-Za-z_][A-Za-z0-9_]{0,59}$/, "Use letters, digits and underscores, like twoSum."),
  argTypes: z.array(z.enum(VALUE_TYPES)).max(8),
  returnType: z.enum(VALUE_TYPES),
  compare: z.enum(["exact", "unordered", "unordered_deep"]),
  starter: z.object({ javascript: source, python: source }),
  solution: z.object({ javascript: source, python: source }),
  tests: z.string().transform((s, ctx) => {
    const parsed = parseTests(s);
    if (parsed.ok) return parsed.tests;
    ctx.addIssue({ code: "custom", message: parsed.error });
    return z.NEVER;
  }),
  hints: z
    .string()
    .transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(500, "Keep each hint under 500 characters.")).max(6, "Use at most 6 hints.")),
  leetcode: z
    .object({
      number: z.coerce.number({ error: "Enter the problem number." }).int().min(1, "Enter the problem number."),
      title: z.string().trim().min(1, "Enter the problem title.").max(200),
      slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use the last part of the problem's address, like two-sum."),
      difficulty: z.enum(["Easy", "Medium", "Hard"]),
    })
    .nullable(),
  videoLessonId: z.uuid().nullable(),
});

export const announcementSchema = z.object({
  courseId: z.uuid(),
  title: z.string().trim().min(3, "Use at least 3 characters.").max(160, "Keep the title under 160 characters."),
  body: z.string().trim().min(1, "Write the announcement.").max(5000, "Keep it under 5,000 characters."),
});

export const gradeSchema = z.object({
  submissionId: z.uuid(),
  // A blank field must not become 0 (Number("") === 0).
  grade: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.coerce.number({ error: "Enter a grade from 0 to 100." }).int("Use a whole number.").min(0, "Use 0 to 100.").max(100, "Use 0 to 100."),
  ),
  feedback: z.string().trim().min(1, "Write some feedback for the learner.").max(5000),
});
