import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * The two strokes of the X, traced from the logo (krudex-global-logo-royal) into a 100-unit box, shared by every drawing
 * of the X. Blue ">" from the x-height down past the baseline; light "<" from above the x-height down to the baseline
 * (y=84). Their bends meet at (58,49); draw the light one first so the blue sits on top, as in the logo.
 */
export const X_LEFT = "21.2,17.6 36.3,17.6 58.1,49 17.5,100 1.5,100 42.8,49";
export const X_RIGHT = "83.4,0 98.5,0 59,48.7 82.8,82.4 67.7,82.4 43.8,49";
/** Leftmost x of the mark (the blue tail's bottom-left corner). */
export const X_MIN_X = 1.5;
/** Rightmost x of the mark (the light stroke's top-right corner). */
export const X_MAX_X = 98.5;

/** The Krudex "X" from the logo. Colors come from tokens, so the light stroke follows the theme. */
export function KrudexX({ className, blue = "var(--brand-blue)", light = "var(--text)" }: { className?: string; blue?: string; light?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={className}>
      <polygon points={X_RIGHT} fill={light} />
      <polygon points={X_LEFT} fill={blue} />
    </svg>
  );
}

/** "Krude" + the split X, set in the brand display font. Pass `href={null}` for a non-link mark. */
export function Wordmark({ href = "/", className }: { href?: string | null; className?: string }) {
  // Accessible name comes from content ("Krude" + a screen-reader-only "x"), not an aria-label, so it always
  // contains the visible text and voice-control users can say what they read.
  const mark = (
    <span className={cn("inline-flex items-baseline font-display text-2xl font-semibold tracking-[-0.04em] text-text", className)}>
      Krude
      {/* Sized from the logo: 0.72em tall, tail hangs 0.115em below the baseline and tucks under the "e". */}
      <KrudexX className="relative top-[0.115em] -ml-[0.15em] h-[0.72em] w-[0.72em] shrink-0" />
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
