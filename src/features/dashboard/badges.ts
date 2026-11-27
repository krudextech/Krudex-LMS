export type BadgeId = "first-lesson" | "streak-7" | "perfect-quiz" | "course-complete";

export type BadgeInput = {
  completedLessonCount: number;
  /** ISO timestamps of lesson activity (progress updated_at and completed_at). Order and duplicates do not matter. */
  activityAt: string[];
  hasPerfectQuiz: boolean;
  certificateCount: number;
  now: Date;
};

export type BadgeStatus = { id: BadgeId; title: string; earned: boolean; howToEarn: string };

const DAY_MS = 86_400_000;
// shortcut: days are UTC calendar days, not the learner's local ones; upgrade when profiles store a time zone.
const dayNumber = (d: Date) => Math.floor(d.getTime() / DAY_MS);

/** Consecutive active days ending today or yesterday (a streak is still alive until a full day is missed). */
export function currentStreak(activityAt: string[], now: Date): number {
  const days = new Set(activityAt.map((iso) => dayNumber(new Date(iso))));
  const today = dayNumber(now);
  let day = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

export function computeBadges(input: BadgeInput): BadgeStatus[] {
  return [
    {
      id: "first-lesson",
      title: "First lesson",
      earned: input.completedLessonCount > 0,
      howToEarn: "Complete any lesson.",
    },
    {
      id: "streak-7",
      title: "7-day streak",
      earned: currentStreak(input.activityAt, input.now) >= 7,
      howToEarn: "Learn on 7 days in a row. Your streak counts until you miss a full day.",
    },
    {
      id: "perfect-quiz",
      title: "Perfect quiz",
      earned: input.hasPerfectQuiz,
      howToEarn: "Score 100% on any quiz.",
    },
    {
      id: "course-complete",
      title: "Course complete",
      earned: input.certificateCount > 0,
      howToEarn: "Finish every lesson in a course to earn its certificate.",
    },
  ];
}
