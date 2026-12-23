import { describe, expect, it } from "vitest";
import { countStudyDays, dueDay, isLate, lessonsPerDay, monthGrid, relativeDay, shiftMonth, weekday } from "./schedule";

describe("due dates", () => {
  it("counts from the day of enrollment, across a month end", () => {
    expect(dueDay("2026-12-23T22:15:00Z", 14)).toBe("2027-01-06");
  });
  it("accepts work handed in at any time on the due day", () => {
    expect(isLate("2027-01-06T23:59:59Z", "2027-01-06")).toBe(false);
    expect(isLate("2027-01-07T00:00:00Z", "2027-01-06")).toBe(true);
  });
});

describe("pace", () => {
  it("counts only the chosen study days, both ends included", () => {
    expect(weekday("2026-12-21")).toBe(1);
    expect(countStudyDays("2026-12-21", "2027-01-03", [1, 3])).toBe(4);
    expect(countStudyDays("2026-12-21", "2026-12-27", [])).toBe(7);
  });
  it("rounds lessons per day up", () => {
    expect(lessonsPerDay(9, "2026-12-21", "2027-01-03", [1, 3])).toBe(3);
  });
  it("has no pace once the date has passed or no study day is left", () => {
    expect(lessonsPerDay(5, "2026-12-23", "2026-12-22", [])).toBeNull();
    expect(lessonsPerDay(5, "2026-12-22", "2026-12-22", [1])).toBeNull();
  });
});

describe("month grid", () => {
  it("covers the month in whole weeks from Monday", () => {
    const weeks = monthGrid("2026-12");
    expect(weeks[0][0]).toBe("2026-11-30");
    expect(weeks.at(-1)!.at(-1)).toBe("2027-01-03");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it("does not add an empty week when the month ends on Sunday", () => {
    expect(monthGrid("2027-02")).toHaveLength(4);
  });
  it("moves over a year end", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
  });
});

it("names nearby days", () => {
  expect(relativeDay("2026-12-24", "2026-12-23")).toBe("tomorrow");
  expect(relativeDay("2026-12-20", "2026-12-23")).toBe("3 days ago");
});
