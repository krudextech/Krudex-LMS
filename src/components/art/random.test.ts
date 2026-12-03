import { describe, expect, it } from "vitest";
import { createRandom, hashString, roundTo } from "./random";

const take = (seed: number, n: number) => {
  const r = createRandom(seed);
  return Array.from({ length: n }, () => r.next());
};

describe("createRandom", () => {
  it("is deterministic: the same seed gives the same sequence", () => {
    expect(take(42, 50)).toEqual(take(42, 50));
  });

  it("gives different sequences for different seeds", () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });

  it("returns floats in [0, 1)", () => {
    for (const v of take(7, 2000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("accepts negative and fractional seeds without producing NaN", () => {
    for (const seed of [-1, -123456789, 0.5, 2 ** 40]) {
      for (const v of take(seed, 20)) expect(Number.isFinite(v)).toBe(true);
    }
  });

  describe("int", () => {
    it("stays within the range and reaches both inclusive bounds", () => {
      const r = createRandom(99);
      const seen = new Set<number>();
      for (let i = 0; i < 2000; i++) {
        const v = r.int(3, 7);
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(3);
        expect(v).toBeLessThanOrEqual(7);
        seen.add(v);
      }
      expect([...seen].sort()).toEqual([3, 4, 5, 6, 7]);
    });

    it("returns the only value when min equals max", () => {
      const r = createRandom(5);
      for (let i = 0; i < 20; i++) expect(r.int(4, 4)).toBe(4);
    });

    it("supports negative ranges", () => {
      const r = createRandom(11);
      for (let i = 0; i < 200; i++) {
        const v = r.int(-12, 12);
        expect(v).toBeGreaterThanOrEqual(-12);
        expect(v).toBeLessThanOrEqual(12);
      }
    });
  });

  describe("pick", () => {
    it("always returns a member, and eventually every member", () => {
      const items = ["a", "b", "c", "d"] as const;
      const r = createRandom(3);
      const seen = new Set<string>();
      for (let i = 0; i < 500; i++) {
        const v = r.pick(items);
        expect(items).toContain(v);
        seen.add(v);
      }
      expect(seen.size).toBe(items.length);
    });

    it("is deterministic per seed", () => {
      const items = [1, 2, 3, 4, 5, 6, 7, 8];
      const a = createRandom(8);
      const b = createRandom(8);
      expect(Array.from({ length: 20 }, () => a.pick(items))).toEqual(Array.from({ length: 20 }, () => b.pick(items)));
    });
  });
});

describe("roundTo", () => {
  it("rounds to the requested digits", () => {
    expect(roundTo(0.1 + 0.2)).toBe(0.3);
    expect(roundTo(1.2345, 2)).toBe(1.23);
    expect(roundTo(2.5, 0)).toBe(3);
  });
});

describe("hashString", () => {
  it("is stable and distinguishes inputs", () => {
    expect(hashString("data")).toBe(hashString("data"));
    expect(hashString("a")).not.toBe(hashString("b"));
  });

  it("returns a non-negative integer", () => {
    for (const s of ["", "data", "日本語のタイトル", "x".repeat(500)]) {
      const h = hashString(s);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
    }
  });
});
