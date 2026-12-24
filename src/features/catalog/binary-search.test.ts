import { describe, expect, it } from "vitest";
import { startSearch, stepSearch } from "./binary-search";

const numbers = [3, 8, 12, 17, 21, 26, 30, 34, 41, 47, 52, 58, 63, 70, 76];

describe("stepSearch", () => {
  it("finds every number of 15 in at most 4 checks", () => {
    for (const target of numbers) {
      let state = startSearch(numbers.length);
      for (let i = 0; i < 4; i++) state = stepSearch(numbers, target, state);
      expect(state.found, String(target)).toBe(true);
      expect(numbers[state.checked.at(-1)!]).toBe(target);
    }
  });

  it("drops the half that cannot hold the target", () => {
    expect(stepSearch(numbers, 63, startSearch(numbers.length))).toEqual({ low: 8, high: 14, checked: [7], found: false });
    expect(stepSearch(numbers, 8, startSearch(numbers.length))).toEqual({ low: 0, high: 6, checked: [7], found: false });
  });

  it("does nothing once found", () => {
    const found = stepSearch(numbers, 34, startSearch(numbers.length));
    expect(found.found).toBe(true);
    expect(stepSearch(numbers, 34, found)).toBe(found);
  });
});
