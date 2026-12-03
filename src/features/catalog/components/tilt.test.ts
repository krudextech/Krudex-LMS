import { describe, expect, it } from "vitest";
import { tiltFor } from "./tilt";

const rect = { left: 100, top: 50, width: 200, height: 100 };

describe("tiltFor", () => {
  it("is flat at the centre", () => {
    expect(tiltFor(200, 100, rect)).toEqual({ rx: 0, ry: 0 });
  });

  it("turns about the y axis at the middle of the right edge", () => {
    expect(tiltFor(300, 100, rect)).toEqual({ rx: 0, ry: 4 });
  });

  it("turns about the x axis at the middle of the top edge", () => {
    expect(tiltFor(200, 50, rect)).toEqual({ rx: 4, ry: 0 });
  });

  it("clamps a pointer outside the rect", () => {
    expect(tiltFor(900, -500, rect)).toEqual({ rx: 4, ry: 4 });
    expect(tiltFor(-900, 900, rect)).toEqual({ rx: -4, ry: -4 });
  });

  it("honours a custom max", () => {
    expect(tiltFor(300, 100, rect, 2).ry).toBe(2);
  });

  it("returns zeros for a zero-size rect, never NaN", () => {
    expect(tiltFor(5, 5, { left: 5, top: 5, width: 0, height: 0 })).toEqual({ rx: 0, ry: 0 });
  });
});
