import type { ReactNode } from "react";
import { ACCENT, ACCENT_SOFT, ArtSvg, BORDER_STRONG, HAIRLINE, INK, MUTED, SURFACE_2 } from "./illustrations";

export type BadgeProps = {
  /** Earned badges are drawn in accent and ink; locked ones are dashed and muted. */
  earned: boolean;
  className?: string;
  /** Accessible name. Without it the badge is decorative; the surrounding UI should state the badge and whether it is earned. */
  title?: string;
};

/** 96x96 medallion: ring, fill and glyph colors depend only on `earned`. */
function Medallion({ earned, className, title, children }: BadgeProps & { children: ReactNode }) {
  const glyph = earned ? INK : MUTED;
  return (
    <ArtSvg viewBox="0 0 96 96" className={className} title={title}>
      <circle
        cx={48}
        cy={48}
        r={44}
        fill={earned ? ACCENT_SOFT : SURFACE_2}
        stroke={earned ? ACCENT : BORDER_STRONG}
        strokeWidth={earned ? 2 : 1.5}
        strokeDasharray={earned ? undefined : "4 4"}
      />
      <circle cx={48} cy={48} r={38} stroke={earned ? ACCENT : HAIRLINE} strokeWidth={0.75} />
      <g stroke={glyph} color={glyph}>
        {children}
      </g>
    </ArtSvg>
  );
}

/** Open book. */
export function BadgeFirstLesson(props: BadgeProps) {
  return (
    <Medallion {...props}>
      <path d="M48 64C42 59 34 58 26 59V34C34 33 42 34 48 39Z" />
      <path d="M48 64C54 59 62 58 70 59V34C62 33 54 34 48 39Z" />
      <path d="M32 42c5 0 10 1 12 3M32 49c5 0 10 1 12 3M64 42c-5 0-10 1-12 3M64 49c-5 0-10 1-12 3" />
    </Medallion>
  );
}

/** Flame above seven dots, one for each day. */
export function BadgeStreak7(props: BadgeProps) {
  return (
    <Medallion {...props}>
      <path d="M48 22C52 32 62 36 62 48C62 58 56 64 48 64C40 64 34 58 34 48C34 42 38 38 40 34C42 38 44 38 44 36C44 30 46 26 48 22Z" />
      <path d="M48 42C51 47 54 49 54 54C54 58 51 60 48 60C45 60 42 58 42 54C42 50 46 47 48 42Z" />
      {[30, 36, 42, 48, 54, 60, 66].map((cx) => (
        <circle key={cx} cx={cx} cy={73} r={1.6} fill="currentColor" stroke="none" />
      ))}
    </Medallion>
  );
}

/** Quiz sheet with every answer ticked. */
export function BadgePerfectQuiz(props: BadgeProps) {
  return (
    <Medallion {...props}>
      <rect x={31} y={24} width={34} height={48} rx={3} />
      <path d="M37 37l2.5 2.5l4.5-5M37 49l2.5 2.5l4.5-5M37 61l2.5 2.5l4.5-5" />
      <path d="M49 37h10M49 49h10M49 61h10" />
    </Medallion>
  );
}

/** Mortarboard with tassel. */
export function BadgeCourseComplete(props: BadgeProps) {
  return (
    <Medallion {...props}>
      <path d="M48 28L74 40L48 52L22 40Z" />
      <path d="M34 47V59C40 65 56 65 62 59V47" />
      <path d="M74 40V56" />
      <circle cx={74} cy={58} r={2.5} />
    </Medallion>
  );
}
