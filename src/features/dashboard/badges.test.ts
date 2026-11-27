import { describe, expect, it } from "vitest";
import { computeBadges, currentStreak, type BadgeInput } from "./badges";

const now = new Date("2026-11-27T12:00:00Z");
/** ISO timestamp `n` days before `now` (same time of day). */
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();
const run = (...offsets: number[]) => offsets.map(daysAgo);

describe("currentStreak", () => {
  it("is 0 with no activity", () => {
    expect(currentStreak([], now)).toBe(0);
  });

  it("counts activity today as 1", () => {
    expect(currentStreak(run(0), now)).toBe(1);
  });

  it("keeps a streak alive when the last activity was yesterday", () => {
    expect(currentStreak(run(1, 2, 3), now)).toBe(3);
  });

  it("is 0 once a full day has been missed", () => {
    expect(currentStreak(run(2, 3, 4), now)).toBe(0);
  });

  it("counts a consecutive run through today", () => {
    expect(currentStreak(run(0, 1, 2, 3, 4), now)).toBe(5);
  });

  it("stops at the first gap", () => {
    expect(currentStreak(run(0, 1, 2, 4, 5, 6), now)).toBe(3);
  });

  it("counts several events on the same day once", () => {
    expect(currentStreak([...run(0, 0, 0), ...run(1, 1)], now)).toBe(2);
  });

  it("ignores input order", () => {
    expect(currentStreak(run(3, 0, 2, 1), now)).toBe(4);
  });

  it("treats days as UTC calendar days at the midnight boundary", () => {
    const justBeforeMidnight = "2026-11-26T23:59:59.999Z";
    const justAfterMidnight = "2026-11-27T00:00:00.000Z";
    expect(currentStreak([justBeforeMidnight, justAfterMidnight], now)).toBe(2);
    // Two events a millisecond apart on different days are two days; two events 23h59m apart on one day are one.
    expect(currentStreak(["2026-11-27T00:00:00.000Z", "2026-11-27T23:59:59.999Z"], now)).toBe(1);
  });

  it("keeps the streak alive at the very start and end of 'yesterday'", () => {
    const earlyToday = new Date("2026-11-27T00:00:00.001Z");
    expect(currentStreak(["2026-11-26T00:00:00.000Z"], earlyToday)).toBe(1);
    const lateToday = new Date("2026-11-27T23:59:59.999Z");
    expect(currentStreak(["2026-11-26T00:00:00.000Z"], lateToday)).toBe(1);
    expect(currentStreak(["2026-11-25T23:59:59.999Z"], lateToday)).toBe(0);
  });
});

describe("computeBadges", () => {
  const base: BadgeInput = { completedLessonCount: 0, activityAt: [], hasPerfectQuiz: false, certificateCount: 0, now };
  const earned = (input: Partial<BadgeInput>) =>
    Object.fromEntries(computeBadges({ ...base, ...input }).map((b) => [b.id, b.earned]));

  it("returns all four badges, all locked, for a brand-new learner", () => {
    expect(earned({})).toEqual({ "first-lesson": false, "streak-7": false, "perfect-quiz": false, "course-complete": false });
  });

  it("explains how to earn every badge", () => {
    for (const b of computeBadges(base)) {
      expect(b.title).not.toBe("");
      expect(b.howToEarn).not.toBe("");
    }
  });

  it("first-lesson unlocks with the first completed lesson", () => {
    expect(earned({ completedLessonCount: 1 })["first-lesson"]).toBe(true);
  });

  it("streak-7 needs 7 consecutive days, not 6", () => {
    expect(earned({ activityAt: run(0, 1, 2, 3, 4, 5) })["streak-7"]).toBe(false);
    expect(earned({ activityAt: run(0, 1, 2, 3, 4, 5, 6) })["streak-7"]).toBe(true);
  });

  it("streak-7 still counts when the 7th day is yesterday", () => {
    expect(earned({ activityAt: run(1, 2, 3, 4, 5, 6, 7) })["streak-7"]).toBe(true);
  });

  it("streak-7 is not earned by 7 active days with a gap", () => {
    expect(earned({ activityAt: run(0, 1, 2, 4, 5, 6, 7) })["streak-7"]).toBe(false);
  });

  it("streak-7 is lost once the streak is broken", () => {
    expect(earned({ activityAt: run(2, 3, 4, 5, 6, 7, 8) })["streak-7"]).toBe(false);
  });

  it("perfect-quiz follows hasPerfectQuiz", () => {
    expect(earned({ hasPerfectQuiz: true })["perfect-quiz"]).toBe(true);
    expect(earned({ hasPerfectQuiz: false })["perfect-quiz"]).toBe(false);
  });

  it("course-complete follows the certificate count", () => {
    expect(earned({ certificateCount: 1 })["course-complete"]).toBe(true);
    expect(earned({ certificateCount: 0 })["course-complete"]).toBe(false);
  });

  it("badges are independent of one another", () => {
    expect(earned({ hasPerfectQuiz: true })).toEqual({
      "first-lesson": false,
      "streak-7": false,
      "perfect-quiz": true,
      "course-complete": false,
    });
  });
});
