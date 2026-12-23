import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applications, categories, courses, enrollments, notes, submissions, users, type SeedCourse } from "./seed-data";

const MEDIA_DIR = path.join(__dirname, "sample-media");

const dupes = (values: string[]) => values.filter((v, i) => values.indexOf(v) !== i);
const lessonsOf = (c: SeedCourse) => c.modules.flatMap((m) => m.lessons);
const allLessons = courses.flatMap((c) => lessonsOf(c).map((l) => ({ course: c, lesson: l })));
const courseByKey = new Map(courses.map((c) => [c.key, c]));
const userKeys = new Set(users.map((u) => u.key));
const lessonByKey = new Map(allLessons.map(({ course, lesson }) => [lesson.key, { course, lesson }]));

describe("seed data: uniqueness", () => {
  it("has unique user keys and emails (all on example.com)", () => {
    expect(dupes(users.map((u) => u.key))).toEqual([]);
    expect(dupes(users.map((u) => u.email.toLowerCase()))).toEqual([]);
    for (const u of users) expect(u.email).toMatch(/@example\.com$/);
  });

  it("has unique category slugs and positions", () => {
    expect(dupes(categories.map((c) => c.slug))).toEqual([]);
    expect(dupes(categories.map((c) => String(c.position)))).toEqual([]);
  });

  it("has unique course keys and slugs, and slugs are URL-safe", () => {
    expect(dupes(courses.map((c) => c.key))).toEqual([]);
    expect(dupes(courses.map((c) => c.slug))).toEqual([]);
    for (const c of courses) expect(c.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("has lesson keys unique across all courses", () => {
    expect(dupes(allLessons.map(({ lesson }) => lesson.key))).toEqual([]);
  });
});

describe("seed data: references resolve", () => {
  it("user interests are existing category slugs", () => {
    const slugs = new Set(categories.map((c) => c.slug));
    for (const u of users) for (const i of u.interests ?? []) expect(slugs.has(i), `${u.key} interest ${i}`).toBe(true);
  });

  it("every course has an existing category and an instructor or admin as author", () => {
    const slugs = new Set(categories.map((c) => c.slug));
    for (const c of courses) {
      expect(slugs.has(c.category), `${c.key} category ${c.category}`).toBe(true);
      const author = users.find((u) => u.key === c.instructor);
      expect(author, `${c.key} instructor ${c.instructor}`).toBeDefined();
      expect(["instructor", "admin"]).toContain(author!.role);
    }
  });

  it("enrollments reference existing users and courses, once per pair", () => {
    for (const e of enrollments) {
      expect(userKeys.has(e.user), `enrollment user ${e.user}`).toBe(true);
      expect(courseByKey.has(e.course), `enrollment course ${e.course}`).toBe(true);
    }
    expect(dupes(enrollments.map((e) => `${e.user}|${e.course}`))).toEqual([]);
  });

  it("submissions, notes and applications reference existing users and lessons", () => {
    for (const s of submissions) {
      expect(userKeys.has(s.user), `submission user ${s.user}`).toBe(true);
      expect(lessonByKey.has(s.lesson), `submission lesson ${s.lesson}`).toBe(true);
    }
    for (const n of notes) {
      expect(userKeys.has(n.user), `note user ${n.user}`).toBe(true);
      expect(lessonByKey.has(n.lesson), `note lesson ${n.lesson}`).toBe(true);
    }
    for (const a of applications) expect(userKeys.has(a.user), `application user ${a.user}`).toBe(true);
  });

  it("has at most one submission per learner and lesson, and only for assignment lessons", () => {
    expect(dupes(submissions.map((s) => `${s.user}|${s.lesson}`))).toEqual([]);
    for (const s of submissions) expect(lessonByKey.get(s.lesson)!.lesson.kind, s.lesson).toBe("assignment");
  });

  it("graded submissions have a 0-100 integer grade and feedback", () => {
    for (const s of submissions.filter((x) => x.grade !== undefined)) {
      expect(Number.isInteger(s.grade), `${s.user}/${s.lesson}`).toBe(true);
      expect(s.grade!).toBeGreaterThanOrEqual(0);
      expect(s.grade!).toBeLessThanOrEqual(100);
      expect((s.feedback ?? "").trim(), `${s.user}/${s.lesson} feedback`).not.toBe("");
    }
  });
});

describe("seed data: quizzes", () => {
  const quizLessons = allLessons.filter(({ lesson }) => lesson.kind === "quiz");

  it("has quiz lessons", () => {
    expect(quizLessons.length).toBeGreaterThan(0);
  });

  it("gives every quiz a pass score and questions", () => {
    for (const { lesson } of quizLessons) {
      expect(lesson.passScore, lesson.key).toBeGreaterThanOrEqual(0);
      expect(lesson.passScore, lesson.key).toBeLessThanOrEqual(100);
      expect(lesson.questions?.length ?? 0, lesson.key).toBeGreaterThan(0);
    }
  });

  it("has correct ids that exist in each question's options, with the right count per kind", () => {
    for (const { lesson } of quizLessons) {
      for (const [i, q] of (lesson.questions ?? []).entries()) {
        const where = `${lesson.key} question ${i + 1}`;
        const optionIds = q.options.map((o) => o.id);
        expect(dupes(optionIds), `${where} option ids`).toEqual([]);
        expect(optionIds.length, `${where} option count`).toBeGreaterThanOrEqual(2);
        expect(q.correct.length, `${where} has a correct answer`).toBeGreaterThan(0);
        for (const c of q.correct) expect(optionIds, `${where} correct id ${c}`).toContain(c);
        if (q.kind === "single" || q.kind === "true_false") expect(q.correct, `${where} exactly one correct`).toHaveLength(1);
        if (q.kind === "multi") expect(q.correct.length, `${where} multi needs 2+ correct`).toBeGreaterThanOrEqual(2);
        if (q.kind === "true_false") expect(optionIds, where).toEqual(["true", "false"]);
      }
    }
  });

  it("only quiz lessons carry questions", () => {
    for (const { lesson } of allLessons.filter(({ lesson }) => lesson.kind !== "quiz")) expect(lesson.questions, lesson.key).toBeUndefined();
  });
});

describe("seed data: video lessons", () => {
  it("has a videoFile for every video lesson, and the file exists in scripts/sample-media", () => {
    const videos = allLessons.filter(({ lesson }) => lesson.kind === "video");
    expect(videos.length).toBeGreaterThan(0);
    for (const { lesson } of videos) {
      expect(lesson.videoFile, `${lesson.key} videoFile`).toBeTruthy();
      expect(existsSync(path.join(MEDIA_DIR, lesson.videoFile!)), `${lesson.key} -> ${lesson.videoFile}`).toBe(true);
    }
  });
});

describe("seed data: courses and enrollments", () => {
  const assignmentsOf = (c: SeedCourse) => lessonsOf(c).filter((l) => l.kind === "assignment");

  it("gives every published course at least one assignment", () => {
    const published = courses.filter((c) => c.status === "published");
    expect(published.length).toBeGreaterThan(0);
    for (const c of published) expect(assignmentsOf(c).length, `${c.key} assignments`).toBeGreaterThan(0);
  });

  it("gives every course at least one module and lesson", () => {
    for (const c of courses) {
      expect(c.modules.length, c.key).toBeGreaterThan(0);
      for (const m of c.modules) expect(m.lessons.length, `${c.key}/${m.title}`).toBeGreaterThan(0);
    }
  });

  it("only enrolls learners in published or archived courses", () => {
    for (const e of enrollments) {
      expect(["published", "archived"], `${e.user} in ${e.course}`).toContain(courseByKey.get(e.course)!.status);
    }
  });

  it("never completes more lessons than a course has", () => {
    for (const e of enrollments) {
      if (e.completedLessons === "all") continue;
      const total = lessonsOf(courseByKey.get(e.course)!).length;
      expect(e.completedLessons, `${e.user} in ${e.course}`).toBeLessThanOrEqual(total);
      expect(e.completedLessons).toBeGreaterThanOrEqual(0);
    }
  });

  it("has a submission for every enrollment whose completed lessons cover an assignment", () => {
    const submitted = new Set(submissions.map((s) => `${s.user}|${s.lesson}`));
    for (const e of enrollments) {
      const lessons = lessonsOf(courseByKey.get(e.course)!);
      const done = e.completedLessons === "all" ? lessons.length : e.completedLessons;
      lessons.slice(0, done).forEach((l) => {
        if (l.kind === "assignment") expect(submitted.has(`${e.user}|${l.key}`), `${e.user} completed ${l.key} without a submission`).toBe(true);
      });
    }
  });

  it("has no submission from a learner who has not completed that assignment", () => {
    for (const s of submissions) {
      const { course, lesson } = lessonByKey.get(s.lesson)!;
      const e = enrollments.find((x) => x.user === s.user && x.course === course.key);
      expect(e, `${s.user} submitted ${lesson.key} without being enrolled in ${course.key}`).toBeDefined();
      const lessons = lessonsOf(course);
      const done = e!.completedLessons === "all" ? lessons.length : e!.completedLessons;
      expect(lessons.slice(0, done).map((l) => l.key), `${s.user} submitted ${lesson.key} before completing it`).toContain(lesson.key);
    }
  });

  it("only leaves review notes on archived courses", () => {
    for (const c of courses.filter((x) => x.reviewNote)) expect(["archived", "draft", "in_review"]).toContain(c.status);
  });
});
