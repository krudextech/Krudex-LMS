import { useId } from "react";
import { X_LEFT, X_RIGHT } from "@/components/shell/wordmark";
import { cn } from "@/lib/cn";

// Diagonal light lines behind the mark; they run past the viewBox so the drift never shows their ends.
const lines = [
  { x: -10, opacity: 0.35 },
  { x: 25, opacity: 0.2 },
  { x: 55, opacity: 0.3 },
  { x: 90, opacity: 0.15 },
  { x: 120, opacity: 0.25 },
  { x: 150, opacity: 0.2 },
  { x: 180, opacity: 0.3 },
  { x: 210, opacity: 0.2 },
];

/** The Krudex split X for the landing hero: two chevrons slide together, light lines drift behind. Decorative. */
export function HeroMark({ className }: { className?: string }) {
  // Unique per instance: with the landing page kept hidden in the DOM (Activity), a shared id could resolve to the hidden copy's gradient.
  const glowId = `krx-hero-glow-${useId().replace(/:/g, "")}`;
  return (
    <svg data-hero-mark aria-hidden="true" focusable="false" viewBox="-30 -10 160 120" className={cn("overflow-hidden", className)}>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="krx-hero-lines" stroke="var(--accent)" strokeWidth="0.4">
        {lines.map((l) => (
          <line key={l.x} x1={l.x} y1={-20} x2={l.x - 60} y2={130} strokeOpacity={l.opacity} />
        ))}
      </g>
      <circle className="krx-hero-glow" cx="58" cy="49" r="60" fill={`url(#${glowId})`} />
      {/* Light first, blue on top where they cross, as in the logo. */}
      <polygon className="krx-chevron-right" points={X_RIGHT} fill="var(--text)" />
      <polygon className="krx-chevron-left" points={X_LEFT} fill="var(--brand-blue)" />
    </svg>
  );
}
