import { X_LEFT, X_MAX_X, X_MIN_X, X_RIGHT } from "@/components/shell/wordmark";
import { CoverMotif } from "./cover-motif";
import { ArtSvg } from "./illustrations";
import { createRandom, hashString } from "./random";

/*
 * Deterministic cover art for a course without an uploaded thumbnail: the Krudex split-X, enlarged and cropped.
 * Everything is drawn in a 640-unit-wide space and scaled, so the card (16:9) and share (1200x630)
 * variants show the same art for the same seed. Colours are fixed hex so covers look the same in both themes.
 */

const SPACE_WIDTH = 640;
const SIZES = { card: { width: 640, height: 360 }, share: { width: 1200, height: 630 } } as const;

export const COVER_PALETTE = [
  { bg: "#0b2a45", chevron: "#4a9ede" },
  { bg: "#123d5e", chevron: "#6fb3e6" },
  { bg: "#0f3d3a", chevron: "#3fb8a9" },
  { bg: "#1f2430", chevron: "#4a9ede" },
  { bg: "#3a2414", chevron: "#e8a25b" },
  { bg: "#14301d", chevron: "#5bc783" },
  { bg: "#3d1a22", chevron: "#ee8073" },
] as const;

const WHITE = "#ffffff";
const MARGIN = 32;
const TITLE = { size: 40, lineHeight: 44, maxChars: 18, maxLines: 3 } as const;
const CATEGORY_MAX_CHARS = 34;
const CATEGORY_SIZE = 18;
/** 18 title characters at 40 units reach about x=430. */
const TITLE_CLEAR_X = 450;

/** Hues for the seeded categories (lower-cased names), so they never collide by hash luck. */
export const CATEGORY_PALETTE: Readonly<Record<string, number>> = {
  data: 0,
  writing: 1,
  "web development": 2,
  business: 3,
  design: 4,
  product: 5,
  "computer science": 6,
};

/** Every course in a category shares a hue; without a category the seed picks one. */
export function coverPaletteIndex(categoryName: string | undefined, seed: number): number {
  const n = COVER_PALETTE.length;
  const key = categoryName?.trim().toLowerCase();
  if (!key) return ((seed % n) + n) % n;
  // Own keys only: a category named "constructor" must not resolve to Object.prototype.
  return Object.hasOwn(CATEGORY_PALETTE, key) ? CATEGORY_PALETTE[key] : hashString(key) % n;
}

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

export type CourseCoverProps = {
  /** Any integer, typically a hash of the course id. Same seed and title always render identical markup. */
  seed: number;
  title: string;
  categoryName?: string;
  variant?: "card" | "share";
  className?: string;
  preserveAspectRatio?: string;
  /** Draws the category's picture without any lettering, for places that already print the title beside the cover. */
  artOnly?: boolean;
};

export function CourseCover({ seed, title, categoryName, variant = "card", className, preserveAspectRatio, artOnly = false }: CourseCoverProps) {
  const { width, height } = SIZES[variant];
  const scale = width / SPACE_WIDTH;
  const spaceHeight = height / scale;
  const { bg, chevron } = COVER_PALETTE[coverPaletteIndex(categoryName, seed)];

  if (artOnly) {
    return (
      <ArtSvg viewBox={`0 0 ${width} ${height}`} className={className} nonScaling={false} preserveAspectRatio={preserveAspectRatio}>
        <g transform={scale === 1 ? undefined : `scale(${scale})`}>
          <rect width={SPACE_WIDTH} height={spaceHeight} fill={bg} stroke="none" />
          <CoverMotif category={categoryName} seed={seed} color={chevron} />
        </g>
      </ArtSvg>
    );
  }

  const rnd = createRandom(seed);
  const big = rnd.int(32, 44) / 10;
  // The mark's leftmost point (the blue tail) stays right of the widest title line.
  const bigX = Math.max(SPACE_WIDTH - Math.round(big * rnd.int(55, 80)), Math.ceil(TITLE_CLEAR_X - X_MIN_X * big));
  const bigY = Math.round(spaceHeight / 2 - big * 50) + rnd.int(-60, 60);
  const small = rnd.int(12, 20) / 10;
  // Clamped so the faded pair stays inside the art, whatever its size.
  const smallX = Math.min(rnd.int(260, 480), Math.floor(SPACE_WIDTH - MARGIN - X_MAX_X * small));
  const smallY = rnd.int(8, 110);

  const lines = wrapTitle(title, TITLE.maxChars, TITLE.maxLines);
  const category = categoryName?.trim().slice(0, CATEGORY_MAX_CHARS).toUpperCase();
  const firstBaseline = spaceHeight - MARGIN - (lines.length - 1) * TITLE.lineHeight;

  return (
    <ArtSvg viewBox={`0 0 ${width} ${height}`} className={className} nonScaling={false} preserveAspectRatio={preserveAspectRatio}>
      <g transform={scale === 1 ? undefined : `scale(${scale})`}>
        <rect width={SPACE_WIDTH} height={spaceHeight} fill={bg} stroke="none" />

        <g transform={`translate(${smallX} ${smallY}) scale(${small})`} stroke={chevron} strokeOpacity={0.35} strokeWidth={2 / small}>
          <polygon points={X_RIGHT} />
          <polygon points={X_LEFT} />
        </g>
        {/* Light first, blue (category colour) on top where they cross, as in the logo. */}
        <g transform={`translate(${bigX} ${bigY}) scale(${big})`} stroke="none">
          <polygon points={X_RIGHT} fill={WHITE} fillOpacity={0.14} />
          <polygon points={X_LEFT} fill={chevron} />
        </g>

        {category ? (
          <text x={MARGIN} y={MARGIN + CATEGORY_SIZE} fill={WHITE} stroke="none" fontSize={CATEGORY_SIZE} fontWeight={600} letterSpacing={2.8}>
            {category}
          </text>
        ) : null}
        <text
          x={MARGIN}
          y={firstBaseline}
          fill={WHITE}
          stroke="none"
          fontSize={TITLE.size}
          fontWeight={600}
          style={{ fontFamily: "var(--font-display)" }}
        >
          {lines.map((line, i) => (
            <tspan key={i} x={MARGIN} dy={i === 0 ? 0 : TITLE.lineHeight}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    </ArtSvg>
  );
}
