import { describe, expect, it } from "vitest";
import { weeklyGoalView } from "./weekly-goal";

describe("weeklyGoalView", () => {
  it.each([
    [60, 120, { fill: 0.5, passed: false }],
    [119, 120, { fill: 119 / 120, passed: false }],
    [120, 120, { fill: 1, passed: true }],
    [138, 120, { fill: 1, passed: true }],
    [400, 120, { fill: 1, passed: true }],
    [0, 30, { fill: 0, passed: false }],
  ])("%i of %i minutes", (minutes, goal, expected) => {
    expect(weeklyGoalView(minutes, goal)).toEqual(expected);
  });
});
