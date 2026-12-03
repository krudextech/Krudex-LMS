import type { CSSProperties } from "react";

// Mirrors --ease-drawer; the Web Animations API cannot read CSS variables.
export const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

/** First-paint list stagger for the `krx-stagger` class. Rows past the eighth appear at once. */
export function staggerProps(i: number): { className?: string; style?: CSSProperties } {
  return i < 8 ? { className: "krx-stagger", style: { "--i": i } as CSSProperties } : {};
}
