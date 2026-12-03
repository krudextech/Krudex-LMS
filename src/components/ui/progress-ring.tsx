import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

type RingSize = "sm" | "md" | "lg";

// Diameter and stroke in px (4px multiples) for the SVG geometry; box and text are the matching classes.
const sizes: Record<RingSize, { diameter: number; stroke: number; box: string; text: string }> = {
  sm: { diameter: 40, stroke: 4, box: "size-10", text: "text-xs" },
  md: { diameter: 64, stroke: 4, box: "size-16", text: "text-sm" },
  lg: { diameter: 96, stroke: 8, box: "size-24", text: "text-xl" },
};

type ProgressRingProps = {
  value: number;
  max?: number;
  /** Accessible name, e.g. "Weekly goal". */
  label: string;
  size?: RingSize;
  className?: string;
};

export function ProgressRing({ value, max = 100, label, size = "md", className }: ProgressRingProps) {
  const { diameter, stroke, box, text } = sizes[size];
  const radius = (diameter - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = Math.min(1, Math.max(0, value / max));
  const circle = { cx: diameter / 2, cy: diameter / 2, r: radius, fill: "none", strokeWidth: stroke };

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn("relative inline-flex shrink-0", box, className)}
    >
      <svg
        width={diameter}
        height={diameter}
        viewBox={`0 0 ${diameter} ${diameter}`}
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle {...circle} className="stroke-surface-2" />
        <circle
          {...circle}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          // The first-view fill (motion.css) starts from an empty ring.
          style={{ "--krx-ring-from": circumference } as CSSProperties}
          className="krx-ring stroke-accent transition-[stroke-dashoffset] duration-[var(--duration-slow)] ease-out"
        />
      </svg>
      <span className={cn("absolute inset-0 flex items-center justify-center font-medium text-text", text)}>
        {Math.round(fraction * 100)}%
      </span>
    </div>
  );
}
