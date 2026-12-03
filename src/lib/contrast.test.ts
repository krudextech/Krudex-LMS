import { describe, expect, it } from "vitest";
import { contrast } from "./contrast";

describe("contrast", () => {
  it("gives 21 for black on white", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  it("gives 1 for identical colors", () => {
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
  });

  it("does not depend on argument order", () => {
    expect(contrast("#236899", "#ffffff")).toBe(contrast("#ffffff", "#236899"));
  });
});
