import { describe, expect, it } from "vitest";
import { LENGTH_BUCKETS, dateFormatter, formatDate, formatDuration, formatRelative, formatTimestamp, roundPartsToMinutes } from "./format";

describe("formatDuration", () => {
  it.each([
    [0, "1 min"],
    [1, "1 sec"],
    [20, "20 sec"],
    [29, "29 sec"],
    [59.6, "1 min"],
    [60, "1 min"],
    [90, "2 min"],
    [45 * 60, "45 min"],
    [3600, "1 h"],
    [7200, "2 h"],
    [8100, "2 h 15 min"],
    [3570, "1 h"], // 59.5 min rounds up to a full hour, not "60 min"
  ])("%i s -> %s", (sec, expected) => {
    expect(formatDuration(sec)).toBe(expected);
  });

  it("never shows less than a minute for negative input", () => {
    expect(formatDuration(-500)).toBe("1 min");
  });
});

describe("roundPartsToMinutes", () => {
  it("makes the rounded parts add up to the rounded total", () => {
    const parts = [13.4, 15.6, 13.6, 50.5].map((m) => m * 60); // total 93.1 min, naive rounding gives 13+16+14+51 = 94
    const rounded = roundPartsToMinutes(parts).map((s) => s / 60);
    expect(rounded.reduce((a, b) => a + b, 0)).toBe(93);
    expect(rounded.every((m, i) => Math.abs(m - parts[i] / 60) < 1)).toBe(true);
  });

  it("leaves parts under a minute alone", () => {
    expect(roundPartsToMinutes([20, 90, 100])).toEqual([20, 60, 120]);
  });
});

describe("dateFormatter", () => {
  it("always uses a three-letter month", () => {
    const fmt = dateFormatter({ day: "numeric", month: "short", timeZone: "UTC" });
    expect(fmt.format(new Date("2026-09-14T12:00:00Z"))).toBe("14 Sep");
    expect(fmt.format(new Date("2026-10-12T12:00:00Z"))).toBe("12 Oct");
  });
});

describe("formatTimestamp", () => {
  it.each([
    [0, "0:00"],
    [5, "0:05"],
    [245, "4:05"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3729, "1:02:09"],
    [4.9, "0:04"],
  ])("%s s -> %s", (sec, expected) => {
    expect(formatTimestamp(sec)).toBe(expected);
  });

  it("clamps negative positions to 0:00", () => {
    expect(formatTimestamp(-30)).toBe("0:00");
  });
});

describe("formatDate", () => {
  it("formats as day, short month, year", () => {
    expect(formatDate("2026-11-27T12:00:00Z")).toBe("27 Nov 2026");
    expect(formatDate("2026-01-05T12:00:00Z")).toBe("5 Jan 2026");
  });
});

describe("formatRelative", () => {
  const now = Date.parse("2026-11-27T12:00:00Z");
  const ago = (sec: number) => new Date(now - sec * 1000).toISOString();
  const MIN = 60;
  const HOUR = 3600;
  const DAY = 86400;

  it("says just now within 45 seconds either way", () => {
    expect(formatRelative(ago(0), now)).toBe("just now");
    expect(formatRelative(ago(44), now)).toBe("just now");
    expect(formatRelative(ago(-44), now)).toBe("just now");
  });

  it.each([
    [45, "1 minute ago"],
    [5 * MIN, "5 minutes ago"],
    [59 * MIN, "59 minutes ago"],
    [HOUR, "1 hour ago"],
    [5 * HOUR, "5 hours ago"],
    [DAY, "yesterday"],
    [3 * DAY, "3 days ago"],
    [7 * DAY, "last week"],
    [21 * DAY, "3 weeks ago"],
    [60 * DAY, "2 months ago"],
    [400 * DAY, "last year"],
    [3 * 365 * DAY, "3 years ago"],
  ])("%i s in the past -> %s", (sec, expected) => {
    expect(formatRelative(ago(sec), now)).toBe(expected);
  });

  it.each([
    [-5 * MIN, "in 5 minutes"],
    [-3 * HOUR, "in 3 hours"],
    [-DAY, "tomorrow"],
    [-3 * DAY, "in 3 days"],
    [-14 * DAY, "in 2 weeks"],
  ])("future timestamps (%i s) -> %s", (sec, expected) => {
    expect(formatRelative(ago(sec), now)).toBe(expected);
  });
});

describe("LENGTH_BUCKETS", () => {
  it("are contiguous, with no gap or overlap, from zero upwards", () => {
    const { short, medium, long } = LENGTH_BUCKETS;
    expect(short.min).toBe(0);
    expect(short.max).toBe(medium.min);
    expect(medium.max).toBe(long.min);
    expect(long.max).toBeGreaterThan(long.min);
  });
});
