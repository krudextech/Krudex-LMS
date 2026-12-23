import { describe, expect, it } from "vitest";
import { courseSettingsSchema, formatTests, gradeSchema, parseTests, quizSchema, slugify } from "./schemas";

const UUID_A = "123e4567-e89b-42d3-a456-426614174000";
const UUID_B = "223e4567-e89b-42d3-a456-426614174001";

describe("slugify", () => {
  it.each([
    ["SQL for Product Analysts", "sql-for-product-analysts"],
    ["  Hello,   World!!  ", "hello-world"],
    ["a --- b", "a-b"],
    ["C++ & C#: a primer", "c-c-a-primer"],
    ["Version 2.0", "version-2-0"],
  ])("%j -> %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("keeps accented words whole (removes the accent, does not split the word)", () => {
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
    expect(slugify("Crème brûlée")).toBe("creme-brulee");
  });

  it("returns an empty string when nothing usable remains", () => {
    expect(slugify("   !!! ")).toBe("");
    expect(slugify("")).toBe("");
  });

  it("never starts or ends with a hyphen", () => {
    expect(slugify("--Hello--")).toBe("hello");
  });

  it("limits to 80 characters", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });

  it("leaves no trailing hyphen when truncation lands on a separator", () => {
    const out = slugify(`${"a".repeat(79)} b`);
    expect(out).toBe("a".repeat(79));
    expect(out.endsWith("-")).toBe(false);
  });

  it("always produces something the course slug schema accepts (or empty)", () => {
    for (const s of ["Intro to SQL!", "Ünïcödé Tïtle", `${"word ".repeat(30)}`, "100% Pure"]) {
      const out = slugify(s);
      expect(out).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });
});

describe("courseSettingsSchema", () => {
  const valid = { id: UUID_A, title: "SQL basics", slug: "sql-basics", categoryId: UUID_B, level: "beginner" as const };

  it("accepts minimal settings and fills defaults", () => {
    const res = courseSettingsSchema.parse(valid);
    expect(res).toMatchObject({ subtitle: "", summary: "", outcomes: [] });
  });

  it.each(["intro-to-sql", "sql", "a1-b2", "2026"])("accepts slug %s", (slug) => {
    expect(courseSettingsSchema.safeParse({ ...valid, slug }).success).toBe(true);
  });

  it.each(["Bad_Slug", "UPPER", "a--b", "-a", "a-", "has space", "", "a/b", "é"])("rejects slug %j", (slug) => {
    expect(courseSettingsSchema.safeParse({ ...valid, slug }).success).toBe(false);
  });

  it("rejects slugs over 80 characters", () => {
    expect(courseSettingsSchema.safeParse({ ...valid, slug: "a".repeat(81) }).success).toBe(false);
    expect(courseSettingsSchema.safeParse({ ...valid, slug: "a".repeat(80) }).success).toBe(true);
  });

  it("splits outcomes by newline, trims them, and drops blank lines", () => {
    const res = courseSettingsSchema.parse({ ...valid, outcomes: "  Write joins \r\n\n Read plans\n   \nTune queries" });
    expect(res.outcomes).toEqual(["Write joins", "Read plans", "Tune queries"]);
  });

  it("accepts 12 outcomes and rejects 13", () => {
    const lines = (n: number) => Array.from({ length: n }, (_, i) => `Outcome ${i + 1}`).join("\n");
    expect(courseSettingsSchema.safeParse({ ...valid, outcomes: lines(12) }).success).toBe(true);
    const res = courseSettingsSchema.safeParse({ ...valid, outcomes: lines(13) });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0].message).toBe("List at most 12 outcomes.");
  });

  it("rejects an outcome over 200 characters", () => {
    expect(courseSettingsSchema.safeParse({ ...valid, outcomes: "x".repeat(201) }).success).toBe(false);
  });

  it("rejects a short title and an unknown level", () => {
    expect(courseSettingsSchema.safeParse({ ...valid, title: "ab" }).success).toBe(false);
    expect(courseSettingsSchema.safeParse({ ...valid, level: "expert" }).success).toBe(false);
  });
});

describe("quizSchema", () => {
  const question = (over: Record<string, unknown> = {}) => ({
    prompt: "What does JOIN do?",
    kind: "single" as const,
    options: [
      { id: "a", text: "Combines rows" },
      { id: "b", text: "Deletes rows" },
    ],
    correct: ["a"],
    ...over,
  });
  const quiz = (questions: unknown[]) => ({ lessonId: UUID_A, passScore: 70, maxAttempts: 3, questions });

  it("accepts a valid quiz and defaults the explanation", () => {
    const res = quizSchema.parse(quiz([question()]));
    expect(res.questions[0].explanation).toBe("");
  });

  it("needs at least 1 question and at most 30", () => {
    expect(quizSchema.safeParse(quiz([])).success).toBe(false);
    expect(quizSchema.safeParse(quiz(Array.from({ length: 30 }, () => question()))).success).toBe(true);
    expect(quizSchema.safeParse(quiz(Array.from({ length: 31 }, () => question()))).success).toBe(false);
  });

  it("needs between 2 and 8 options", () => {
    const opts = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `o${i}`, text: `Option ${i}` }));
    expect(quizSchema.safeParse(quiz([question({ options: opts(1), correct: ["o0"] })])).success).toBe(false);
    expect(quizSchema.safeParse(quiz([question({ options: opts(2), correct: ["o0"] })])).success).toBe(true);
    expect(quizSchema.safeParse(quiz([question({ options: opts(8), correct: ["o0"] })])).success).toBe(true);
    expect(quizSchema.safeParse(quiz([question({ options: opts(9), correct: ["o0"] })])).success).toBe(false);
  });

  it("needs at least one correct answer", () => {
    const res = quizSchema.safeParse(quiz([question({ correct: [] })]));
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0].message).toBe("Mark the correct answer.");
  });

  it("rejects blank option text and blank prompts", () => {
    expect(quizSchema.safeParse(quiz([question({ options: [{ id: "a", text: " " }, { id: "b", text: "x" }] })])).success).toBe(false);
    expect(quizSchema.safeParse(quiz([question({ prompt: "   " })])).success).toBe(false);
  });

  it("bounds the pass score to 0-100 and attempts to 0-20", () => {
    const base = quiz([question()]);
    expect(quizSchema.safeParse({ ...base, passScore: 101 }).success).toBe(false);
    expect(quizSchema.safeParse({ ...base, passScore: -1 }).success).toBe(false);
    expect(quizSchema.safeParse({ ...base, maxAttempts: 21 }).success).toBe(false);
    expect(quizSchema.safeParse({ ...base, maxAttempts: 0 }).success).toBe(true);
  });
});

describe("gradeSchema", () => {
  const valid = { submissionId: UUID_A, grade: 85, feedback: "Good work." };

  it.each([0, 1, 100])("accepts grade %i", (grade) => {
    expect(gradeSchema.safeParse({ ...valid, grade }).success).toBe(true);
  });

  it.each([-1, 101, 85.5, "abc"])("rejects grade %j", (grade) => {
    expect(gradeSchema.safeParse({ ...valid, grade }).success).toBe(false);
  });

  it("coerces a grade typed into a form field", () => {
    expect(gradeSchema.parse({ ...valid, grade: "90" }).grade).toBe(90);
  });

  it("rejects an empty grade field instead of recording it as 0", () => {
    expect(gradeSchema.safeParse({ ...valid, grade: "" }).success).toBe(false);
  });

  it("requires feedback, ignoring whitespace", () => {
    expect(gradeSchema.safeParse({ ...valid, feedback: "" }).success).toBe(false);
    expect(gradeSchema.safeParse({ ...valid, feedback: "   " }).success).toBe(false);
  });
});

describe("parseTests", () => {
  it("reads one test per line and skips blank lines", () => {
    expect(parseTests('[[2, 7], 9] => [0, 1]\n\n  ["a => b"] => null  ')).toEqual({
      ok: true,
      tests: [
        { args: [[2, 7], 9], expected: [0, 1] },
        { args: ["a => b"], expected: null },
      ],
    });
  });

  it("round-trips through formatTests", () => {
    const tests = [{ args: [[1, null], "x"], expected: { a: true } }];
    expect(parseTests(formatTests(tests))).toEqual({ ok: true, tests });
  });

  it.each([
    ["[1] 2", "Line 1: put => between"],
    ["[1] => 1\n5 => 5", "Line 2: wrap the arguments in [ ]"],
    ["['a'] => 1", "Line 1: this isn't valid JSON"],
    ["  \n", "Add at least one test"],
    [Array(51).fill("[1] => 1").join("\n"), "Use at most 50 tests"],
  ])("explains what is wrong with %j", (text, message) => {
    const result = parseTests(text);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(message);
  });
});
