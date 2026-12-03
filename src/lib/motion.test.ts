import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EASE_DRAWER, staggerProps } from "./motion";

describe("staggerProps", () => {
  it.each([0, 7])("staggers row %i", (i) => {
    expect(staggerProps(i)).toEqual({ className: "krx-stagger", style: { "--i": i } });
  });

  it("leaves rows past the eighth static", () => {
    expect(staggerProps(8)).toEqual({});
  });
});

describe("EASE_DRAWER", () => {
  it("matches the token", () => {
    const tokens = readFileSync("src/styles/tokens.css", "utf8");
    expect(tokens).toContain(`--ease-drawer: ${EASE_DRAWER}`);
  });
});
