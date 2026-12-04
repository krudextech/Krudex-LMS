import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mp4DurationSec } from "./mp4-duration";

describe("mp4DurationSec", () => {
  it("reads the length of every sample video", () => {
    const dir = new URL("./sample-media/", import.meta.url);
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".mp4"))) {
      const sec = mp4DurationSec(readFileSync(new URL(f, dir)));
      expect(sec, f).toBeGreaterThan(1);
      expect(sec, f).toBeLessThan(600);
    }
  });

  it("reads a version-0 header", () => {
    // size, "mvhd", version 0 + flags, created, modified, timescale 1000, duration 20000
    const b = new Uint8Array(32);
    const v = new DataView(b.buffer);
    b.set([0x6d, 0x76, 0x68, 0x64], 4);
    v.setUint32(20, 1000);
    v.setUint32(24, 20000);
    expect(mp4DurationSec(b)).toBe(20);
  });

  it("returns null without a movie header", () => {
    expect(mp4DurationSec(new Uint8Array(64))).toBeNull();
  });
});
