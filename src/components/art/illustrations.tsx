import clsx from "clsx";
import type { ReactNode } from "react";
import { roundTo } from "./random";

/*
 * Krudex illustration set: 1.5px ink line drawings over flat --surface-2 / --accent-soft shapes, one sparing accent.
 * Colors come only from CSS variables, so every drawing follows the light/dark theme with no extra work.
 * Server-safe: no hooks, no browser APIs, no randomness.
 */

export const INK = "var(--text)";
export const MUTED = "var(--text-muted)";
export const HAIRLINE = "var(--border)";
export const BORDER_STRONG = "var(--border-strong)";
export const PAPER = "var(--surface)";
export const SURFACE_2 = "var(--surface-2)";
export const ACCENT = "var(--accent)";
export const ACCENT_SOFT = "var(--accent-soft)";
export const ACCENT_FG = "var(--accent-fg)";

export type ArtProps = {
  className?: string;
  /** Accessible name. Without it the drawing is decorative and hidden from assistive tech. */
  title?: string;
};

type ArtSvgProps = ArtProps & {
  viewBox: string;
  /** Keep strokes at 1.5 screen pixels however far the drawing is scaled. Turn off where the stroke should scale with the art. */
  nonScaling?: boolean;
  /** Passed to the svg as is, e.g. "xMinYMid slice" to crop one side when the box is not the art's shape. */
  preserveAspectRatio?: string;
  children: ReactNode;
};

export function ArtSvg({ viewBox, className, title, nonScaling = true, preserveAspectRatio, children }: ArtSvgProps) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      className={clsx(nonScaling && "[&_*]:[vector-effect:non-scaling-stroke]", className)}
      fill="none"
      stroke={INK}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(title ? { role: "img" } : { "aria-hidden": true, focusable: "false" })}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** One path of short horizontal strokes, used for "lines of text" on paper. */
function textLines(x: number, y: number, gap: number, widths: readonly number[]): string {
  return widths.map((w, i) => `M${x} ${y + i * gap}h${w}`).join("");
}

/** A book lying flat, seen from the side: cover, page block. */
function FlatBook({ x, y, w, h, fill = SURFACE_2 }: { x: number; y: number; w: number; h: number; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill={fill} />
      <rect x={x + 8} y={y + 4} width={w - 11} height={h - 8} rx={1} fill={PAPER} />
    </g>
  );
}

/* ------------------------------------------------------------------ Hero */

const HERO_STEPS = [0, 1, 2, 3] as const;
const HERO_ROW_WIDTHS = [64, 48, 56] as const;

export function HeroStudy({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 560 420" className={className} title={title}>
      <circle cx={512} cy={54} r={20} fill={ACCENT_SOFT} />

      {/* Sheets of notes, top left */}
      <rect x={66} y={72} width={86} height={108} rx={4} fill={SURFACE_2} transform="rotate(4 109 126)" />
      <g transform="rotate(-6 99 118)">
        <rect x={56} y={64} width={86} height={108} rx={4} fill={PAPER} />
        <path d="M70 82h24" stroke={ACCENT} />
        <path d={textLines(70, 98, 12, [58, 44, 58, 50, 30])} stroke={BORDER_STRONG} />
      </g>

      <path d="M24 380H536" />

      {/* Three hops up the staircase, ending behind the book */}
      <path d="M95 308Q125 218 205 248M205 248Q235 158 315 188M315 188Q345 98 425 128" stroke={ACCENT} strokeDasharray="2 6" />
      {[95, 205, 315].map((cx, i) => (
        <circle key={cx} cx={cx} cy={308 - i * 60} r={3.5} fill={ACCENT} stroke="none" />
      ))}

      {/* Course modules, stacked: column i holds i + 1 slabs */}
      {HERO_STEPS.map((i) =>
        HERO_STEPS.filter((j) => j <= i).map((j) => {
          const x = 40 + i * 110;
          const y = 320 - j * 60;
          const done = i + j <= 2;
          return (
            <g key={`${i}-${j}`}>
              <rect x={x} y={y} width={110} height={60} fill={(i + j) % 2 === 0 ? SURFACE_2 : ACCENT_SOFT} />
              <path d={textLines(x + 14, y + 20, 14, [HERO_ROW_WIDTHS[(i + 2 * j) % 3], 36])} stroke={BORDER_STRONG} />
              <circle cx={x + 90} cy={y + 20} r={6} fill={done ? ACCENT : PAPER} stroke={done ? ACCENT : INK} />
              {done ? <path d={`M${x + 87} ${y + 20}l2 2.5l4-5`} stroke={ACCENT_FG} /> : null}
            </g>
          );
        }),
      )}

      {/* Open book on the top step */}
      <g transform="translate(0 -8)">
        <path d="M425 62v14M385 70l8 12M465 70l-8 12" stroke={ACCENT} />
        <path d="M344 130Q388 124 425 136Q462 124 506 130V140Q462 134 425 146Q388 134 344 140Z" fill={ACCENT_SOFT} />
        <path d="M425 134Q388 122 350 128V88Q388 82 425 96Z" fill={PAPER} />
        <path d="M425 134Q462 122 500 128V88Q462 82 425 96Z" fill={PAPER} />
        <path d="M362 106Q388 100 412 110M362 118Q388 112 412 122M438 110Q462 100 488 106M438 122Q462 112 488 118" stroke={BORDER_STRONG} />
        <path d="M421 98H429V152L425 148L421 152Z" fill={ACCENT} stroke={ACCENT} />
      </g>
    </ArtSvg>
  );
}

/* ---------------------------------------------------------- Empty states */

export function EmptyEnrollments({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M12 170H228" />
      {/* Pool of lamp light and the outline of a book that is not there yet */}
      <path d="M80 42L120 36L164 104H82Z" fill={ACCENT_SOFT} stroke="none" />
      <rect x={112} y={96} width={44} height={8} rx={1.5} stroke={BORDER_STRONG} strokeDasharray="3 4" />
      {/* Desk */}
      <path d="M36 118V170M204 118V170" />
      <rect x={130} y={118} width={70} height={26} fill={PAPER} />
      <path d="M155 131h20" />
      <rect x={20} y={108} width={200} height={10} rx={2} fill={SURFACE_2} />
      {/* Lamp */}
      <g transform="translate(52 108)">
        <path d="M0 -8V-58L32 -98" />
        <rect x={-24} y={-8} width={48} height={8} rx={3} fill={SURFACE_2} />
        <circle cx={0} cy={-58} r={4} fill={PAPER} />
        <path d="M22 -96L44 -102L68 -72L26 -66Z" fill={ACCENT_SOFT} stroke={ACCENT} />
      </g>
    </ArtSvg>
  );
}

export function EmptySearch({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M24 164H216" />
      <g transform="rotate(-9 90 80)">
        <rect x={38} y={48} width={104} height={64} rx={3} fill={SURFACE_2} />
        <path d="M46 64h88" stroke={BORDER_STRONG} />
      </g>
      <g transform="rotate(5 110 88)">
        <rect x={62} y={56} width={104} height={64} rx={3} fill={PAPER} />
        <path d="M70 72h88M70 88h88M70 104h88" stroke={HAIRLINE} />
        <path d="M70 72h88" stroke={BORDER_STRONG} />
      </g>
      <rect x={0} y={-6} width={44} height={12} rx={6} fill={SURFACE_2} transform="translate(172 118) rotate(45)" />
      <circle cx={150} cy={96} r={34} fill={ACCENT_SOFT} fillOpacity={0.55} />
      <path d="M130 84a22 22 0 0 1 14-10" stroke={ACCENT} />
    </ArtSvg>
  );
}

export function EmptyStudio({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M20 168H220" />
      <path d="M64 126L52 168M176 126L188 168M120 126V168" />
      <path d="M52 30H188L204 118H36Z" fill={SURFACE_2} />
      <path d="M84 46H148L156 54V102H84Z" fill={PAPER} />
      <path d="M148 46V54H156" />
      <path d="M94 62h22" stroke={ACCENT} />
      <rect x={30} y={118} width={180} height={8} rx={2} fill={PAPER} />
      {/* Pencil resting on the ledge */}
      <rect x={134} y={108} width={44} height={6} fill={ACCENT_SOFT} />
      <path d="M134 108L123 111L134 114Z" fill={PAPER} />
      <path d="M123 111L127 109.7V112.3Z" fill={ACCENT} stroke={ACCENT} strokeWidth={1} />
      <rect x={178} y={108} width={6} height={6} rx={1.5} fill={SURFACE_2} />
    </ArtSvg>
  );
}

export function EmptyGrading({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M28 152H212" />
      <rect x={72} y={28} width={96} height={124} rx={3} fill={SURFACE_2} transform="rotate(-4 120 90)" />
      <rect x={72} y={28} width={96} height={124} rx={3} fill={SURFACE_2} transform="rotate(3 120 90)" />
      <rect x={72} y={28} width={96} height={124} rx={3} fill={PAPER} />
      <path d="M84 46h30" stroke={ACCENT} />
      <path d={textLines(84, 64, 12, [72, 60, 66, 44])} stroke={BORDER_STRONG} />
      <circle cx={140} cy={128} r={16} fill={ACCENT_SOFT} stroke={ACCENT} />
      <path d="M132 128l5.5 5.5l11-12" stroke={ACCENT} />
    </ArtSvg>
  );
}

export function EmptyNotifications({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M64 136V158M64 158L84 136M176 136V158M176 158L156 136" />
      <rect x={28} y={128} width={184} height={8} rx={2} fill={SURFACE_2} />
      <FlatBook x={162} y={112} w={46} h={16} fill={ACCENT_SOFT} />
      <FlatBook x={168} y={98} w={38} h={14} />
      <circle cx={112} cy={38} r={4} fill={PAPER} />
      <path d="M112 44C90 44 86 70 84 92L80 116H144L140 92C138 70 134 44 112 44Z" fill={ACCENT_SOFT} />
      <path d="M76 116H148a6 6 0 0 1 0 12H76a6 6 0 0 1 0-12Z" fill={SURFACE_2} />
      <path d="M97 64C95 74 94 82 93 92" stroke={ACCENT} />
    </ArtSvg>
  );
}

export function EmptyCertificates({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 240 180" className={className} title={title}>
      <path d="M84 32L120 14L156 32" />
      <circle cx={120} cy={14} r={2.5} fill={ACCENT} stroke={ACCENT} />
      <rect x={60} y={32} width={120} height={92} rx={2} fill={SURFACE_2} />
      <rect x={70} y={42} width={100} height={72} fill={PAPER} />
      <rect x={80} y={52} width={80} height={52} stroke={BORDER_STRONG} strokeDasharray="4 4" />
      <circle cx={120} cy={78} r={12} stroke={BORDER_STRONG} strokeDasharray="3 4" />
      <path d="M24 150H216" />
      <path d="M24 150v8M68 150v8M112 150v8M156 150v8M200 150v8" stroke={HAIRLINE} />
    </ArtSvg>
  );
}

/* ------------------------------------------------------------ Onboarding */

type Tone = "plain" | "mark";
type BookSpec = readonly [width: number, height: number, tone: Tone];

/** Left edge of each book in a row, so layout stays a pure function of the specs. */
function placeBooks(books: readonly BookSpec[], x0: number, gap: number) {
  const placed: { x: number; spec: BookSpec }[] = [];
  let x = x0;
  for (const spec of books) {
    placed.push({ x, spec });
    x += spec[0] + gap;
  }
  return placed;
}

function BookRow({ books, x, base }: { books: readonly BookSpec[]; x: number; base: number }) {
  return (
    <>
      {placeBooks(books, x, 2).map(({ x: bx, spec: [w, h, tone] }) => {
        const top = base - h;
        const marked = tone === "mark";
        return (
          <g key={bx}>
            <rect x={bx} y={top} width={w} height={h} rx={1.5} fill={marked ? ACCENT_SOFT : SURFACE_2} stroke={marked ? ACCENT : INK} />
            <path d={`M${bx} ${top + 7}h${w}M${bx} ${base - 7}h${w}`} stroke={marked ? ACCENT : BORDER_STRONG} />
            {marked ? <circle cx={bx + w / 2} cy={top - 8} r={2.5} fill={ACCENT} stroke="none" /> : null}
          </g>
        );
      })}
    </>
  );
}

const SHELF_1: readonly BookSpec[] = [
  [12, 40, "plain"], [16, 32, "plain"], [14, 42, "mark"], [10, 36, "plain"], [18, 30, "plain"],
  [12, 40, "plain"], [16, 34, "mark"], [14, 38, "plain"], [12, 28, "plain"],
];
const SHELF_2: readonly BookSpec[] = [
  [16, 36, "plain"], [12, 40, "plain"], [14, 28, "plain"], [18, 38, "mark"], [12, 34, "plain"], [14, 42, "plain"], [10, 30, "plain"],
];
const SHELF_3: readonly BookSpec[] = [
  [14, 34, "plain"], [18, 40, "mark"], [12, 30, "plain"], [16, 38, "plain"], [12, 42, "plain"],
  [14, 32, "mark"], [18, 36, "plain"], [10, 28, "plain"], [14, 40, "plain"],
];

export function OnboardingInterests({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 320 220" className={className} title={title}>
      <rect x={24} y={14} width={272} height={182} rx={3} fill={PAPER} />
      <rect x={24} y={66} width={272} height={6} fill={SURFACE_2} />
      <rect x={24} y={122} width={272} height={6} fill={SURFACE_2} />
      <rect x={24} y={178} width={272} height={6} fill={SURFACE_2} />
      <rect x={24} y={14} width={272} height={182} rx={3} />
      <BookRow books={SHELF_1} x={36} base={66} />
      <FlatBook x={206} y={54} w={72} h={12} fill={ACCENT_SOFT} />
      <BookRow books={SHELF_2} x={36} base={122} />
      <path d="M232 122L236 108H256L260 122Z" fill={ACCENT_SOFT} />
      <path d="M246 108V92M246 100q-10-4-12-14M246 96q10-4 12-14" />
      <BookRow books={SHELF_3} x={36} base={178} />
      <FlatBook x={218} y={166} w={62} h={12} />
      <FlatBook x={224} y={154} w={50} h={12} />
    </ArtSvg>
  );
}

export function OnboardingGoal({ className, title }: ArtProps) {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const [r0, r1] = i % 3 === 0 ? [36, 42] : [39, 42];
    return `M${roundTo(100 + r0 * s)} ${roundTo(106 - r0 * c)}L${roundTo(100 + r1 * s)} ${roundTo(106 - r1 * c)}`;
  }).join("");
  return (
    <ArtSvg viewBox="0 0 320 220" className={className} title={title}>
      <path d="M24 170H296" />
      <path d="M72 152L62 170M128 152L138 170" />
      <circle cx={100} cy={106} r={56} fill={PAPER} />
      <path d={ticks} stroke={BORDER_STRONG} />
      <path d="M100 60A46 46 0 0 1 123 145.8" stroke={ACCENT} strokeWidth={3} />
      <path d="M100 106L126 91M100 106L83 96" />
      <circle cx={100} cy={106} r={3} fill={INK} />
      <FlatBook x={170} y={148} w={120} h={22} />
      <FlatBook x={178} y={126} w={104} h={22} fill={ACCENT_SOFT} />
      <FlatBook x={172} y={104} w={112} h={22} />
      <path d="M232 104V82L248 88L232 94" fill={ACCENT} stroke={ACCENT} />
    </ArtSvg>
  );
}

export function OnboardingFirstCourse({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 320 220" className={className} title={title}>
      <path d="M204 190H284L306 214H190Z" fill={ACCENT_SOFT} stroke="none" />
      <path d="M24 190H296" />
      {/* Signpost at the start of the path */}
      <path d="M44 190V136" />
      <path d="M44 140H84L92 148L84 156H44Z" fill={ACCENT_SOFT} />
      <path d="M52 148h24" stroke={ACCENT} />
      {/* Path, converging on the threshold */}
      <path d="M58 216L222 190H262L160 216Z" fill={SURFACE_2} />
      <ellipse cx={142} cy={209.5} rx={16} ry={3.6} fill={PAPER} />
      <ellipse cx={182} cy={201.7} rx={11} ry={2.8} fill={PAPER} />
      <ellipse cx={215} cy={195.2} rx={7} ry={1.8} fill={PAPER} />
      {/* Door, open onto a lit room */}
      <rect x={200} y={44} width={84} height={146} fill={ACCENT_SOFT} />
      <path d="M200 44L240 56V178L200 190Z" fill={PAPER} />
      <path d="M208 70L232 76V108L208 104Z" stroke={BORDER_STRONG} />
      <circle cx={232} cy={122} r={2.5} fill={INK} />
      <path d="M150 44H169V60M150 38V52" />
      <rect x={162} y={60} width={14} height={20} rx={3} fill={ACCENT_SOFT} />
      <circle cx={169} cy={70} r={3} fill={ACCENT} stroke="none" />
    </ArtSvg>
  );
}

/* ---------------------------------------------------------------- Errors */

/** The ragged tear line, shared by both halves of the page so they fit back together. */
const TEAR = "L140 44L130 58L141 72L131 86L140 100L130 114L141 128L131 142L140 156L132 170";

export function NotFoundArt({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 280 200" className={className} title={title}>
      <g transform="rotate(-2 90 100)">
        <path d={`M58 30H132${TEAR}H58Z`} fill={PAPER} />
        <path d="M72 44h26" stroke={ACCENT} />
        <path d={textLines(72, 62, 12, [46, 38, 44, 30])} stroke={BORDER_STRONG} />
      </g>
      <g transform="translate(16 6) rotate(5 180 100)">
        <path d={`M132 30${TEAR}H222V30Z`} fill={SURFACE_2} />
        <path d={textLines(154, 80, 12, [54, 40, 50, 30])} stroke={BORDER_STRONG} />
      </g>
      <path d="M126 180l6-4l2 7Z" fill={ACCENT_SOFT} />
      <path d="M150 188l5-3l1 6Z" fill={SURFACE_2} />
    </ArtSvg>
  );
}

export function ServerErrorArt({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 280 200" className={className} title={title}>
      <path d="M20 184H260" />
      {/* Lamp, dark */}
      <g transform="translate(76 184)">
        <path d="M0 -8V-58L32 -98" />
        <rect x={-26} y={-8} width={52} height={8} rx={3} fill={SURFACE_2} />
        <circle cx={0} cy={-58} r={4} fill={PAPER} />
        <path d="M22 -96L44 -102L68 -72L26 -66Z" fill={SURFACE_2} />
        <circle cx={47} cy={-66} r={5} fill={PAPER} stroke={BORDER_STRONG} strokeDasharray="2 3" />
      </g>
      {/* Cord ends in a plug that has come out of the wall socket */}
      <path d="M102 178C124 190 160 172 196 164" />
      <rect x={196} y={152} width={26} height={24} rx={5} fill={SURFACE_2} />
      <path d="M222 158H238M222 170H238" />
      <rect x={252} y={138} width={24} height={44} rx={3} fill={SURFACE_2} />
      <path d="M258 158H268M258 170H268" />
      <path d="M236 146l-4-8M243 143v-9M249 146l2-8" stroke={ACCENT} />
    </ArtSvg>
  );
}

export function NoAccessArt({ className, title }: ArtProps) {
  return (
    <ArtSvg viewBox="0 0 280 200" className={className} title={title}>
      <path d="M30 186H250" />
      <rect x={66} y={176} width={12} height={10} fill={SURFACE_2} />
      <rect x={202} y={176} width={12} height={10} fill={SURFACE_2} />
      <rect x={56} y={36} width={168} height={140} rx={3} fill={SURFACE_2} />
      <rect x={66} y={46} width={148} height={54} rx={2} fill={PAPER} />
      <rect x={120} y={70} width={40} height={6} rx={3} fill={SURFACE_2} />
      <rect x={66} y={108} width={148} height={56} rx={2} fill={PAPER} />
      {/* Padlock fastened over the lower drawer */}
      <path d="M131 126v-6a9 9 0 0 1 18 0v6" />
      <rect x={124} y={126} width={32} height={26} rx={4} fill={ACCENT_SOFT} stroke={ACCENT} />
      <circle cx={140} cy={137} r={3} fill={INK} />
      <path d="M140 139v6" />
    </ArtSvg>
  );
}
