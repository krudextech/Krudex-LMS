// Pure date logic for due dates, finish dates and study days.
// shortcut: days are UTC calendar days, like streaks and the weekly goal; upgrade when profiles store a time zone.

const DAY_MS = 86_400_000;

/** "2026-12-23" */
export const isoDay = (d: Date | string) => new Date(d).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => isoDay(new Date(Date.parse(day) + n * DAY_MS));
/** ISO weekday: Monday = 1, Sunday = 7. */
export const weekday = (day: string) => ((new Date(day).getUTCDay() + 6) % 7) + 1;

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** The day an assignment is due for a learner, counted from the day they enrolled. */
export const dueDay = (enrolledAt: string, afterDays: number) => addDays(isoDay(enrolledAt), afterDays);
/** Handing in any time on the due day is on time. */
export const isLate = (submittedAt: string, due: string) => isoDay(submittedAt) > due;

/** Study days from `from` to `to`, both included. With no study days chosen, every day counts. */
export function countStudyDays(from: string, to: string, studyDays: number[]): number {
  let n = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) if (studyDays.length === 0 || studyDays.includes(weekday(day))) n++;
  return n;
}

/** Lessons per study day needed to finish by the target, or null when the date has passed or no study day is left. */
export function lessonsPerDay(lessonsLeft: number, today: string, target: string, studyDays: number[]): number | null {
  const days = countStudyDays(today, target, studyDays);
  return days === 0 ? null : Math.ceil(lessonsLeft / days);
}

/** Whole weeks, Monday first, that cover a month given as "2026-12". */
export function monthGrid(month: string): string[][] {
  const first = `${month}-01`;
  const start = addDays(first, 1 - weekday(first));
  const weeks: string[][] = [];
  for (let day = start; day.slice(0, 7) <= month; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  return weeks;
}

export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

/** "today", "tomorrow", "in 5 days", "3 days ago". */
export function relativeDay(day: string, today: string): string {
  const diff = Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(diff, "day");
}
