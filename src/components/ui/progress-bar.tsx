import { useId } from "react";
import { cn } from "@/lib/cn";

type ProgressBarProps = {
  value: number;
  max?: number;
  /** Names the bar, e.g. "Course progress". Always announced; visible only with `showLabel`. */
  label: string;
  showLabel?: boolean;
  className?: string;
};

export function ProgressBar({ value, max = 100, label, showLabel = false, className }: ProgressBarProps) {
  const labelId = useId();
  const percent = Math.round(Math.min(1, Math.max(0, value / max)) * 100);

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className={cn("flex justify-between gap-3 text-sm", !showLabel && "sr-only")}>
        <span id={labelId} className="min-w-0 truncate text-muted">
          {label}
        </span>
        <span className="font-medium text-text">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-[var(--duration-slow)] ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
