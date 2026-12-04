"use client";

import { useId, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui";
import { dateFormatter } from "@/lib/format";

type Point = { week: string; count: number };

// Weeks are plain dates (Monday). Format them in UTC so the server and the browser print the same text.
const dayFmt = dateFormatter({ day: "numeric", month: "short", timeZone: "UTC" });
const fullFmt = dateFormatter({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const asDate = (week: string) => new Date(`${week}T00:00:00Z`);

const axisText = { fill: "var(--text-muted)", fontSize: 12 };

export function SignupsChart({ data }: { data: Point[] }) {
  const [showData, setShowData] = useState(false);
  const tableId = useId();
  const total = data.reduce((sum, p) => sum + p.count, 0);
  const points = data.map((p) => ({ ...p, label: dayFmt.format(asDate(p.week)) }));

  return (
    <div className="flex flex-col gap-4">
      <div
        role="img"
        aria-label={`Bar chart of weekly signups: ${total} in total across ${data.length} weeks. Use Show data for the numbers.`}
        className="h-64 w-full"
      >
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 256 }}>
          <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={axisText} tickLine={false} stroke="var(--border)" minTickGap={24} />
            <YAxis allowDecimals={false} tick={axisText} tickLine={false} axisLine={false} width={32} />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              labelFormatter={(_, items) => {
                const week = items?.[0]?.payload?.week;
                return week ? `Week of ${fullFmt.format(asDate(week))}` : "";
              }}
              formatter={(value) => [value, "Signups"]}
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-control)", color: "var(--text)" }}
              labelStyle={{ color: "var(--text)" }}
              itemStyle={{ color: "var(--text)" }}
            />
            <Bar dataKey="count" fill="var(--accent)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-sm text-muted">Weeks start on Monday, so the first and last bars can cover fewer than seven days.</p>
      <div>
        <Button variant="secondary" size="sm" aria-expanded={showData} aria-controls={tableId} onClick={() => setShowData((v) => !v)}>
          {showData ? "Hide data" : "Show data"}
        </Button>
      </div>
      <div id={tableId} hidden={!showData} className="max-h-80 overflow-auto rounded-card border border-border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Signups per week</caption>
          <thead className="sticky top-0 border-b border-border bg-surface-2 text-muted">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">Week starting</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Signups</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((p) => (
              <tr key={p.week}>
                <td className="px-4 py-2">{fullFmt.format(asDate(p.week))}</td>
                <td className="px-4 py-2 text-right tabular-nums">{p.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
