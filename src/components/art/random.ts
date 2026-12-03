/** Deterministic PRNG (mulberry32). Art must never call Math.random: the same seed has to draw the same markup on server and client. */

export type Random = {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** One element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
};

export function createRandom(seed: number): Random {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
  };
}

/** Stable unsigned 32-bit string hash (multiplier 31). */
export function hashString(s: string): number {
  let hash = 0;
  for (const ch of s) hash = (Math.imul(hash, 31) + ch.codePointAt(0)!) >>> 0;
  return hash;
}

/** Rounds for compact, stable SVG numbers (avoids 0.30000000000000004 in markup). */
export function roundTo(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
