import { X_LEFT, X_RIGHT } from "@/components/shell/wordmark";
import { createRandom } from "./random";

/*
 * What a course is about, drawn large: one picture per category in the 640x360 cover space, varied by the course's seed.
 * Flat shapes in the category colour plus two tints of white, so the set reads as one family.
 */

type MotifProps = { seed: number; color: string };

const WHITE = "#ffffff";
const FAINT = 0.12;
const SOFT = 0.28;

/** Data: a bar chart with one bar that stands out. */
function Bars({ seed, color }: MotifProps) {
  const rnd = createRandom(seed);
  const heights = Array.from({ length: 7 }, (_, i) => 60 + i * 18 + rnd.int(-28, 40));
  const peak = rnd.int(3, 5);
  heights[peak] = 236;
  return (
    <g stroke="none">
      {heights.map((h, i) => (
        <rect key={i} x={92 + i * 68} y={300 - h} width={48} height={h} rx={6} fill={i === peak ? color : WHITE} fillOpacity={i === peak ? 1 : i % 2 ? FAINT : SOFT} />
      ))}
      <rect x={72} y={308} width={496} height={4} rx={2} fill={WHITE} fillOpacity={SOFT} />
    </g>
  );
}

/** Design: three overlapping primitives. */
function Shapes({ seed, color }: MotifProps) {
  const dx = createRandom(seed).int(-24, 24);
  return (
    <g stroke="none">
      <rect x={148 + dx} y={70} width={184} height={184} rx={20} fill={WHITE} fillOpacity={SOFT} />
      <circle cx={362 + dx} cy={204} r={104} fill={color} />
      <path d={`M${430 + dx} 62l92 158h-184z`} fill={WHITE} fillOpacity={0.4} />
    </g>
  );
}

/** Web development: an opening and a closing tag. */
function Tags({ color }: MotifProps) {
  return (
    <g fill="none" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round">
      <path d="M212 92l-92 88 92 88" stroke={WHITE} strokeOpacity={SOFT} />
      <path d="M428 92l92 88-92 88" stroke={WHITE} strokeOpacity={SOFT} />
      <path d="M362 78l-84 204" stroke={color} />
    </g>
  );
}

/** Product: one path that splits in two, and the variant that won. */
function Split({ seed, color }: MotifProps) {
  const upWins = createRandom(seed).int(0, 1) === 1;
  const win = { stroke: color, strokeOpacity: 1 };
  const lose = { stroke: WHITE, strokeOpacity: SOFT };
  return (
    <g fill="none" strokeWidth={26} strokeLinecap="round">
      <path d="M296 180c80 0 72 86 152 86h32" {...(upWins ? lose : win)} />
      <path d="M296 180c80 0 72-86 152-86h32" {...(upWins ? win : lose)} />
      <path d="M96 180h180" stroke={WHITE} strokeOpacity={0.4} />
      <circle cx={522} cy={94} r={30} strokeWidth={14} {...(upWins ? win : lose)} />
      <circle cx={522} cy={266} r={30} strokeWidth={14} {...(upWins ? lose : win)} />
    </g>
  );
}

/** Writing: a paragraph with the sentence being worked on. */
function Paragraph({ seed, color }: MotifProps) {
  const rnd = createRandom(seed);
  const widths = [rnd.int(300, 400), rnd.int(380, 430), rnd.int(230, 300), rnd.int(340, 420), rnd.int(160, 240)];
  return (
    <g stroke="none">
      {widths.map((w, i) => (
        <rect key={i} x={104} y={72 + i * 48} width={w} height={22} rx={11} fill={i === 2 ? color : WHITE} fillOpacity={i === 2 ? 1 : i % 2 ? FAINT : SOFT} />
      ))}
      <rect x={104 + widths[2] + 16} y={156} width={6} height={46} rx={3} fill={WHITE} />
    </g>
  );
}

const TREE = [
  { x: 320, y: 70 },
  { x: 204, y: 176 },
  { x: 436, y: 176 },
  { x: 140, y: 286 },
  { x: 268, y: 286 },
  { x: 372, y: 286 },
  { x: 500, y: 286 },
];

/** Computer science: a binary tree with one root-to-leaf search path. */
function Tree({ seed, color }: MotifProps) {
  const leaf = createRandom(seed).int(3, 6);
  const path = new Set([0, Math.floor((leaf - 1) / 2), leaf]);
  return (
    <g fill="none" strokeWidth={10}>
      {TREE.slice(1).map((n, i) => {
        const p = TREE[Math.floor(i / 2)];
        const on = path.has(i + 1);
        return <path key={i} d={`M${p.x} ${p.y}L${n.x} ${n.y}`} stroke={on ? color : WHITE} strokeOpacity={on ? 1 : FAINT} />;
      })}
      {TREE.map((n, i) => (
        // The tint sits on an opaque disc so the lines do not show through it.
        <g key={i} stroke="none">
          <circle cx={n.x} cy={n.y} r={i === 0 ? 34 : 28} fill={path.has(i) ? color : "#6d5560"} />
        </g>
      ))}
    </g>
  );
}

/** Any other category: the Krudex X. */
function Mark({ color }: MotifProps) {
  return (
    <g transform="translate(182 42) scale(2.76)" stroke="none">
      <polygon points={X_RIGHT} fill={WHITE} fillOpacity={SOFT} />
      <polygon points={X_LEFT} fill={color} />
    </g>
  );
}

const MOTIFS = new Map([
  ["data", Bars],
  ["design", Shapes],
  ["web development", Tags],
  ["product", Split],
  ["writing", Paragraph],
  ["computer science", Tree],
]);

export function CoverMotif({ category, seed, color }: MotifProps & { category?: string }) {
  const draw = MOTIFS.get(category?.trim().toLowerCase() ?? "") ?? Mark;
  return draw({ seed, color });
}
