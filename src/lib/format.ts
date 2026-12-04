/** "45 min", "2 h", "2 h 15 min". */
export function formatDuration(totalSec: number): string {
  // Under a minute, say so: a 20-second clip labelled "1 min" reads as a mismatch next to its player.
  if (totalSec > 0 && Math.round(totalSec) < 60) return `${Math.round(totalSec)} sec`;
  const minutes = Math.max(1, Math.round(totalSec / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "4:05" or "1:02:09" for video positions. */
export function formatTimestamp(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** "27 Nov 2026". */
export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

const relFmt = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "just now", "5 minutes ago", "yesterday", "3 weeks ago". */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 45) return "just now";
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["minute", 60],
    ["hour", 3600],
    ["day", 86400],
    ["week", 604800],
    ["month", 2629800],
    ["year", 31557600],
  ];
  let chosen = units[0];
  for (const u of units) if (abs >= u[1]) chosen = u;
  return relFmt.format(Math.round(diffSec / chosen[1]), chosen[0]);
}

/** Length buckets used by the catalog filter (PRD P-01). */
export const LENGTH_BUCKETS = {
  short: { label: "Under 2 hours", min: 0, max: 2 * 3600 },
  medium: { label: "2 to 6 hours", min: 2 * 3600, max: 6 * 3600 },
  long: { label: "Over 6 hours", min: 6 * 3600, max: Number.MAX_SAFE_INTEGER },
} as const;
export type LengthBucket = keyof typeof LENGTH_BUCKETS;

export const LEVEL_LABEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;
