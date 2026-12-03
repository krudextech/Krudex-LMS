import { describe, expect, it } from "vitest";
import { weeklyGoalView } from "./weekly-goal";

describe("weeklyGoalView", () => {
  it.each([
    [60, 120, { firstLap: 0.5, secondLap: 0, passed: false }],
    [120, 120, { firstLap: 1, secondLap: 0, passed: true }],
    [180, 120, { firstLap: 1, secondLap: 0.5, passed: true }],
    [252, 120, { firstLap: 1, secondLap: 1, passed: true }],
    [400, 120, { firstLap: 1, secondLap: 1, passed: true }],
    [0, 30, { firstLap: 0, secondLap: 0, passed: false }],
  ])("%i of %i minutes", (minutes, goal, expected) => {
    expect(weeklyGoalView(minutes, goal)).toEqual(expected);
  });
});
