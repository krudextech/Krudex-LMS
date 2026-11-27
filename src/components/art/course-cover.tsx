import type { ReactNode } from "react";
import { ACCENT, ACCENT_SOFT, ArtSvg, BORDER_STRONG, INK, MUTED, PAPER, SURFACE_2 } from "./illustrations";
import { createRandom, type Random } from "./random";

/*
 * Deterministic cover art for a course without an uploaded thumbnail.
 * Everything is drawn in a 640-unit-wide space and scaled, so the card (16:9) and share (1200x630)
 * variants show the same pattern for the same seed.
 */

const SPACE_WIDTH = 640;
const SIZES = { card: { width: 640, height: 360 }, share: { width: 1200, height: 630 } } as const;
const FAMILIES = ["grid", "waves", "rings", "stripes", "dots"] as const;

const PANEL = { x: 24, width: 420, padX: 20, margin: 24 } as const;
const TITLE = { size: 24, lineHeight: 28, maxChars: 24, maxLines: 3 } as const;
const CATEGORY_MAX_CHARS = 34;
const GLYPH_SLOT = 44;

type PatternArgs = { rnd: Random; id: string; primary: string; secondary: string; height: number };

/** Greedy word wrap on character count. Overlong words are split; text past `maxLines` is cut with an ellipsis. */
export function wrapTitle(title: string, maxChars: number, maxLines: number): string[] {
  const words = title
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => word.match(new RegExp(`.{1,${maxChars}}`, "gu")) ?? []);

  const lines: string[] = [];
  let truncated = false;
  for (const word of words) {
    const last = lines.length - 1;
    if (last >= 0 && lines[last].length + 1 + word.length <= maxChars) {
      lines[last] += ` ${word}`;
    } else if (lines.length < maxLines) {
      lines.push(word);
    } else {
      truncated = true;
      break;
    }
  }
  if (truncated) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = `${last.length >= maxChars ? last.slice(0, maxChars - 1).trimEnd() : last}…`;
  }
  return lines;
}

function tiledPattern({ id, size, rotation, offsetX, offsetY, children }: {
  id: string;
  size: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
  children: ReactNode;
}) {
  return (
    <pattern
      id={id}
      width={size}
      height={size}
      patternUnits="userSpaceOnUse"
      patternTransform={`rotate(${rotation}) translate(${offsetX} ${offsetY})`}
    >
      {children}
    </pattern>
  );
}

function fillWith(id: string, height: number) {
  return <rect width={SPACE_WIDTH} height={height} fill={`url(#${id})`} stroke="none" />;
}

function gridPattern({ rnd, id, primary, secondary, height }: PatternArgs) {
  const d = rnd.int(3, 7) * 8;
  const rotation = rnd.pick([0, 15, 30, 45]);
  const half = d / 2;
  return (
    <>
      <defs>
        {tiledPattern({
          id,
          size: d,
          rotation,
          offsetX: rnd.int(0, d - 1),
          offsetY: rnd.int(0, d - 1),
          children: (
            <>
              <path d={`M${d} 0H0V${d}`} stroke={primary} strokeWidth={1} />
              <path d={`M${half - 3} ${half}h6M${half} ${half - 3}v6`} stroke={secondary} strokeWidth={1} />
            </>
          ),
        })}
      </defs>
      {fillWith(id, height)}
    </>
  );
}

function stripesPattern({ rnd, id, primary, secondary, height }: PatternArgs) {
  const stripe = rnd.int(3, 8);
  const d = stripe * rnd.pick([2, 3, 4]);
  const rotation = rnd.pick([-60, -45, -30, 30, 45, 60]);
  return (
    <>
      <defs>
        {tiledPattern({
          id,
          size: d,
          rotation,
          offsetX: rnd.int(0, d - 1),
          offsetY: 0,
          children: (
            <>
              <rect width={stripe} height={d} fill={primary} fillOpacity={0.5} stroke="none" />
              <path d={`M${d - 0.5} 0V${d}`} stroke={secondary} strokeWidth={1} />
            </>
          ),
        })}
      </defs>
      {fillWith(id, height)}
    </>
  );
}

function dotsPattern({ rnd, id, primary, secondary, height }: PatternArgs) {
  const d = rnd.int(4, 8) * 4;
  const r = rnd.int(2, 4);
  const rotation = rnd.pick([0, 0, 30, 45]);
  return (
    <>
      <defs>
        {tiledPattern({
          id,
          size: d,
          rotation,
          offsetX: rnd.int(0, d - 1),
          offsetY: rnd.int(0, d - 1),
          children: (
            <>
              <circle cx={d / 4} cy={d / 4} r={r} fill={primary} stroke="none" />
              <circle cx={(d * 3) / 4} cy={(d * 3) / 4} r={r - 1} fill={secondary} stroke="none" />
            </>
          ),
        })}
      </defs>
      {fillWith(id, height)}
    </>
  );
}

function wavesPattern({ rnd, primary, secondary, height }: PatternArgs) {
  const spacing = rnd.int(5, 9) * 4;
  const wavelength = rnd.int(18, 36) * 4;
  const amplitude = rnd.int(6, 16);
  const startX = -wavelength + rnd.int(0, wavelength - 1);
  const tilt = rnd.int(-12, 12);
  const half = wavelength / 2;
  const segments = Math.ceil((SPACE_WIDTH + 60 - startX) / half) - 1;
  const rows = Math.ceil((height + 120) / spacing);
  return (
    <g transform={`rotate(${tilt} ${SPACE_WIDTH / 2} ${height / 2})`} strokeWidth={1.5}>
      {Array.from({ length: rows }, (_, i) => {
        const y = -60 + i * spacing;
        return (
          <path
            key={y}
            d={`M${startX} ${y}q${wavelength / 4} ${-amplitude} ${half} 0${`t${half} 0`.repeat(segments)}`}
            stroke={i % 3 === 0 ? secondary : primary}
          />
        );
      })}
    </g>
  );
}

function ringsPattern({ rnd, primary, secondary }: PatternArgs) {
  const cx = rnd.int(0, SPACE_WIDTH);
  const cy = rnd.int(40, 320);
  const step = rnd.int(5, 8) * 4;
  const accentEvery = rnd.int(3, 5);
  const count = Math.floor(760 / step);
  return (
    <g strokeWidth={1.25}>
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} cx={cx} cy={cy} r={(i + 1) * step} stroke={(i + 1) % accentEvery === 0 ? secondary : primary} />
      ))}
    </g>
  );
}

const PATTERNS = { grid: gridPattern, waves: wavesPattern, rings: ringsPattern, stripes: stripesPattern, dots: dotsPattern } as const;

export type CourseCoverProps = {
  /** Any integer, typically a hash of the course id. Same seed and title always render identical markup. */
  seed: number;
  title: string;
  categoryName?: string;
  /** Small mark for a top-right corner badge. Must be an SVG element (for example a 24px Lucide icon): it is placed inside the SVG. */
  glyph?: ReactNode;
  variant?: "card" | "share";
  className?: string;
};

export function CourseCover({ seed, title, categoryName, glyph, variant = "card", className }: CourseCoverProps) {
  const { width, height } = SIZES[variant];
  const scale = width / SPACE_WIDTH;
  const spaceHeight = height / scale;

  const rnd = createRandom(seed);
  const family = rnd.pick(FAMILIES);
  const background = rnd.pick([SURFACE_2, ACCENT_SOFT]);
  const [primary, secondary] = rnd.pick([
    [ACCENT, BORDER_STRONG],
    [BORDER_STRONG, ACCENT],
  ]);
  const pattern = PATTERNS[family]({ rnd, id: `cover-${seed >>> 0}`, primary, secondary, height: spaceHeight });

  const lines = wrapTitle(title, TITLE.maxChars, TITLE.maxLines);
  const category = categoryName?.trim().slice(0, CATEGORY_MAX_CHARS).toUpperCase();
  const categoryHeight = category ? 24 : 0;
  const panelHeight = 18 + categoryHeight + 20 + Math.max(lines.length - 1, 0) * TITLE.lineHeight + 6 + 18;
  const panelY = spaceHeight - PANEL.margin - panelHeight;
  const textX = PANEL.x + PANEL.padX;
  const firstBaseline = panelY + 18 + categoryHeight + 20;
  const glyphX = SPACE_WIDTH - PANEL.margin - GLYPH_SLOT;

  return (
    <ArtSvg viewBox={`0 0 ${width} ${height}`} className={className} nonScaling={false}>
      <g transform={scale === 1 ? undefined : `scale(${scale})`}>
        <rect width={SPACE_WIDTH} height={spaceHeight} fill={background} stroke="none" />
        {pattern}

        <rect x={PANEL.x} y={panelY} width={PANEL.width} height={panelHeight} rx={6} fill={PAPER} stroke={BORDER_STRONG} strokeWidth={1} />
        {category ? (
          <text x={textX} y={panelY + 18 + 9} fill={MUTED} stroke="none" fontSize={11} fontWeight={600} letterSpacing={1.2}>
            {category}
          </text>
        ) : null}
        <text
          x={textX}
          y={firstBaseline}
          fill={INK}
          stroke="none"
          fontSize={TITLE.size}
          fontWeight={600}
          style={{ fontFamily: "var(--font-display)" }}
        >
          {lines.map((line, i) => (
            <tspan key={i} x={textX} dy={i === 0 ? 0 : TITLE.lineHeight}>
              {line}
            </tspan>
          ))}
        </text>

        {glyph ? (
          <g transform={`translate(${glyphX} ${PANEL.margin})`}>
            <circle cx={GLYPH_SLOT / 2} cy={GLYPH_SLOT / 2} r={GLYPH_SLOT / 2} fill={PAPER} stroke={BORDER_STRONG} strokeWidth={1} />
            <g transform={`translate(${(GLYPH_SLOT - 24) / 2} ${(GLYPH_SLOT - 24) / 2})`} color={INK}>
              {glyph}
            </g>
          </g>
        ) : null}
      </g>
    </ArtSvg>
  );
}
