import { ACCENT, ArtSvg, BORDER_STRONG } from "./illustrations";
import { createRandom, roundTo } from "./random";

/*
 * Guilloché frame for a landscape A4 certificate: braided sine bands along the four sides, rosettes in the corners.
 * Strokes scale with the page (no non-scaling-stroke) so the proportions survive print.
 */

const WIDTH = 1123;
const HEIGHT = 794;
const MARGIN = 20; // outer rule
const BAND = 56; // distance from the outer rule to the inner rule
const CENTER = MARGIN + BAND / 2; // centre line of the band, and centre of each corner rosette

const BRAID = [
  { phase: 0, amplitude: 1, stroke: ACCENT, width: 1.25 },
  { phase: Math.PI / 2, amplitude: 0.6, stroke: BORDER_STRONG, width: 0.75 },
  { phase: Math.PI, amplitude: 1, stroke: ACCENT, width: 1 },
  { phase: (3 * Math.PI) / 2, amplitude: 0.6, stroke: BORDER_STRONG, width: 1 },
] as const;

/**
 * A sine wave along +x as cubic segments, one per quarter period. Each segment uses the true tangents at its ends,
 * which keeps the error under 2% of the amplitude while emitting about a quarter of the points a polyline would need.
 */
function sinePath(length: number, amplitude: number, cycles: number, phase: number): string {
  const k = (2 * Math.PI * cycles) / length;
  const step = length / (4 * cycles);
  const y = (x: number) => amplitude * Math.sin(k * x + phase);
  const slope = (x: number) => amplitude * k * Math.cos(k * x + phase);
  const p = (n: number) => roundTo(n);

  let d = `M0 ${p(y(0))}`;
  for (let i = 0; i < 4 * cycles; i++) {
    const x0 = i * step;
    const x1 = x0 + step;
    d += `C${p(x0 + step / 3)} ${p(y(x0) + (slope(x0) * step) / 3)} ${p(x1 - step / 3)} ${p(y(x1) - (slope(x1) * step) / 3)} ${p(x1)} ${p(y(x1))}`;
  }
  return d;
}

/** A closed rose-like curve: radius swings around `base` by `swing`, `petals` times per turn. */
function rosettePath(base: number, swing: number, petals: number, phase: number): string {
  const samples = 120;
  const points = Array.from({ length: samples }, (_, i) => {
    const a = (2 * Math.PI * i) / samples;
    const r = base + swing * Math.cos(petals * a + phase);
    return `${roundTo(r * Math.cos(a))} ${roundTo(r * Math.sin(a))}`;
  });
  return `M${points.join("L")}Z`;
}

export type CertificateBorderProps = {
  /** Typically derived from the course id, so every certificate for a course shares its frame. */
  seed: number;
  className?: string;
};

export function CertificateBorder({ seed, className }: CertificateBorderProps) {
  const rnd = createRandom(seed);
  const wavelength = rnd.int(44, 58);
  const amplitude = rnd.int(13, 18);
  const phaseShift = rnd.next() * 2 * Math.PI;
  const petals = rnd.int(5, 9);
  const rosetteId = `certificate-rosette-${seed >>> 0}`;

  const innerWidth = WIDTH - 2 * (MARGIN + BAND);
  const innerHeight = HEIGHT - 2 * (MARGIN + BAND);
  const horizontalCycles = Math.round(innerWidth / wavelength);
  const verticalCycles = Math.round(innerHeight / wavelength);

  const band = (length: number, cycles: number, transform: string) => (
    <g transform={transform}>
      {BRAID.map((wave, i) => (
        <path
          key={i}
          d={sinePath(length, amplitude * wave.amplitude, cycles, wave.phase + phaseShift)}
          stroke={wave.stroke}
          strokeWidth={wave.width}
          pathLength={1}
        />
      ))}
    </g>
  );

  const corners = [
    [CENTER, CENTER],
    [WIDTH - CENTER, CENTER],
    [CENTER, HEIGHT - CENTER],
    [WIDTH - CENTER, HEIGHT - CENTER],
  ] as const;

  return (
    <ArtSvg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} nonScaling={false}>
      <defs>
        <g id={rosetteId}>
          <circle r={22} stroke={BORDER_STRONG} strokeWidth={0.75} pathLength={1} />
          <path d={rosettePath(14, 7, petals, 0)} stroke={ACCENT} strokeWidth={1} pathLength={1} />
          <path d={rosettePath(14, 7, petals, Math.PI)} stroke={BORDER_STRONG} strokeWidth={1} pathLength={1} />
          <circle r={3} stroke={ACCENT} strokeWidth={1} pathLength={1} />
        </g>
      </defs>

      <rect x={MARGIN} y={MARGIN} width={WIDTH - 2 * MARGIN} height={HEIGHT - 2 * MARGIN} stroke={BORDER_STRONG} strokeWidth={1.25} pathLength={1} />
      <rect x={MARGIN + 6} y={MARGIN + 6} width={WIDTH - 2 * (MARGIN + 6)} height={HEIGHT - 2 * (MARGIN + 6)} stroke={ACCENT} strokeWidth={0.75} pathLength={1} />
      <rect x={MARGIN + BAND - 6} y={MARGIN + BAND - 6} width={innerWidth + 12} height={innerHeight + 12} stroke={ACCENT} strokeWidth={0.75} pathLength={1} />
      <rect x={MARGIN + BAND} y={MARGIN + BAND} width={innerWidth} height={innerHeight} stroke={BORDER_STRONG} strokeWidth={1.25} pathLength={1} />

      {band(innerWidth, horizontalCycles, `translate(${MARGIN + BAND} ${CENTER})`)}
      {band(innerWidth, horizontalCycles, `translate(${MARGIN + BAND} ${HEIGHT - CENTER})`)}
      {band(innerHeight, verticalCycles, `translate(${CENTER} ${MARGIN + BAND}) rotate(90)`)}
      {band(innerHeight, verticalCycles, `translate(${WIDTH - CENTER} ${MARGIN + BAND}) rotate(90)`)}

      {corners.map(([x, y]) => (
        <use key={`${x}-${y}`} href={`#${rosetteId}`} x={x} y={y} />
      ))}
    </ArtSvg>
  );
}
