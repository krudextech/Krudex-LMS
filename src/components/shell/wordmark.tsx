import Link from "next/link";
import { cn } from "@/lib/cn";

/** Polygon points of the two chevrons, shared by every drawing of the X (hero mark, completion seal). */
export const X_LEFT = "6,2 30,2 58,50 30,98 6,98 34,50";
export const X_RIGHT = "94,2 70,2 42,50 70,98 94,98 66,50";

/**
 * The Krudex "X": two chevrons meeting in the middle — a blue one pointing right and a light one pointing left,
 * as in the brand logo reveal. Colors come from tokens, so it works on light and dark backgrounds.
 */
export function KrudexX({ className, blue = "var(--accent)", light = "var(--text)" }: { className?: string; blue?: string; light?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={className}>
      <polygon points={X_LEFT} fill={blue} />
      <polygon points={X_RIGHT} fill={light} />
    </svg>
  );
}

/** "Krude" + the split X, set in the brand display font. Pass `href={null}` for a non-link mark. */
export function Wordmark({ href = "/", className }: { href?: string | null; className?: string }) {
  // Accessible name comes from content ("Krude" + a screen-reader-only "x"), not an aria-label, so it always
  // contains the visible text and voice-control users can say what they read.
  const mark = (
    <span className={cn("inline-flex items-baseline font-display text-2xl font-medium tracking-tight text-text", className)}>
      Krude
      <KrudexX className="ml-[0.04em] h-[0.7em] w-[0.7em]" />
      <span className="sr-only">x</span>
    </span>
  );
  return href ? (
    <Link href={href} className="inline-flex min-h-6 items-center rounded-control">
      {mark}
    </Link>
  ) : (
    mark
  );
}

/** BUILD • SOLVE • SCALE, as in the brand reveal. Decorative lines either side. */
export function Tagline({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-xs font-medium uppercase tracking-[0.3em] text-muted", className)}>
      <span aria-hidden="true" className="h-px w-8 bg-accent" />
      <span>
        Build <span aria-hidden="true" className="text-accent">•</span> Solve <span aria-hidden="true" className="text-accent">•</span> Scale
      </span>
      <span aria-hidden="true" className="h-px w-8 bg-accent" />
    </p>
  );
}
