import { describe, expect, it } from "vitest";
import { claimFirstView, classWhileAnimating } from "./first-view";

const fakeStorage = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

describe("claimFirstView", () => {
  it("is true once per key, then false", () => {
    const storage = fakeStorage();
    expect(claimFirstView("a", () => storage)).toBe(true);
    expect(claimFirstView("a", () => storage)).toBe(false);
    expect(claimFirstView("b", () => storage)).toBe(true);
  });

  it("is false, without throwing, when storage is unavailable", () => {
    expect(
      claimFirstView("a", () => {
        throw new Error("blocked");
      }),
    ).toBe(false);
  });

  it("is false when writing throws (quota or private mode)", () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(claimFirstView("a", () => storage)).toBe(false);
  });
});

describe("classWhileAnimating", () => {
  const fakeEl = () => {
    const classes = new Set<string>();
    const listeners = new Map<string, () => void>();
    return {
      classList: { add: (c: string) => void classes.add(c), remove: (c: string) => void classes.delete(c) },
      addEventListener: (type: string, fn: () => void) => void listeners.set(type, fn),
      fire: (type: string) => listeners.get(type)?.(),
      has: (c: string) => classes.has(c),
    };
  };

  it("adds the class, then drops it when the animation ends", () => {
    const el = fakeEl();
    classWhileAnimating(el, "x");
    expect(el.has("x")).toBe(true);
    el.fire("animationend");
    expect(el.has("x")).toBe(false);
  });

  it("drops it when the animation is cancelled (display:none by Activity)", () => {
    const el = fakeEl();
    classWhileAnimating(el, "x");
    el.fire("animationcancel");
    expect(el.has("x")).toBe(false);
  });
});
