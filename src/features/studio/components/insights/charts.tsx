"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Colors come from the design tokens as CSS variables, so the charts follow light and dark themes.
const axis = { stroke: "var(--border)" } as const;
const tick = { fill: "var(--text-muted)", fontSize: 12 } as const;
const tooltipProps = {
  cursor: { fill: "var(--surface-2)" },
  contentStyle: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-control)", color: "var(--text)", fontSize: 14 },
  labelStyle: { color: "var(--text)", fontWeight: 500 },
  itemStyle: { color: "var(--text)" },
} as const;

type CountPoint = { label: string; count: number };

/** Vertical bars of counts; used for enrollments per week and the quiz score distribution. */
export function CountBars({ data, seriesName, xLabel }: { data: CountPoint[]; seriesName: string; xLabel?: string }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: xLabel ? 20 : 0, left: -16 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={tick} {...axis} interval="preserveStartEnd" minTickGap={8} label={xLabel ? { value: xLabel, position: "insideBottom", offset: -12, fill: "var(--text-muted)", fontSize: 12 } : undefined} />
        <YAxis allowDecimals={false} tick={tick} {...axis} />
        <Tooltip {...tooltipProps} />
        <Bar dataKey="count" name={seriesName} fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

type LessonPoint = { title: string; percent: number };

/** Up to two lines of at most `width` characters each; the second ends in an ellipsis when the title is longer. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let rest = text.trim();
  for (let i = 0; i < 2 && rest; i++) {
    if (i === 1 || rest.length <= width) {
      lines.push(rest.length > width ? `${rest.slice(0, width - 1).trimEnd()}…` : rest);
      break;
    }
    const cut = rest.lastIndexOf(" ", width);
    const at = cut > 0 ? cut : width;
    lines.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  return lines;
}

function LessonTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const lines = wrap(payload?.value ?? "", 22);
  return (
    <text x={x - 8} y={y} textAnchor="end" fill="var(--text-muted)" fontSize={12}>
      <title>{payload?.value}</title>
      {lines.map((line, i) => (
        <tspan key={i} x={x - 8} dy={i === 0 ? `${0.32 - (lines.length - 1) * 0.6}em` : "1.2em"}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/** Horizontal bars: share of enrolled learners who completed each lesson, in curriculum order. */
export function LessonFunnel({ data }: { data: LessonPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={data.length * 48 + 32}>
      <BarChart data={data} layout="vertical" accessibilityLayer={false} margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={tick} {...axis} />
        <YAxis type="category" dataKey="title" width={190} tick={<LessonTick />} {...axis} interval={0} />
        <Tooltip {...tooltipProps} formatter={(v) => [`${v}%`, "Completed"]} />
        <Bar dataKey="percent" name="Completed" fill="var(--accent)" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
          <LabelList dataKey="percent" position="right" formatter={(v) => `${v}%`} fill="var(--text-muted)" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
