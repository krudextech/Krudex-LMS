import type { ReactNode } from "react";
import { Card } from "@/components/ui";

type ChartCardProps = {
  id: string;
  title: string;
  description: string;
  /** False shows `emptyMessage` instead of the chart. */
  hasData: boolean;
  emptyMessage: string;
  /** One sentence for screen readers; the chart itself is hidden from them. */
  summary: string;
  chart: ReactNode;
  table: { headers: string[]; rows: (string | number)[][] };
};

/** Title, chart and a "Show data" table, since an SVG chart is not readable by assistive technology. */
export function ChartCard({ id, title, description, hasData, emptyMessage, summary, chart, table }: ChartCardProps) {
  return (
    <Card as="section" aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-lg font-semibold text-text">
          {title}
        </h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {hasData ? (
        <>
          <div role="img" aria-label={summary} className="min-w-0">
            {chart}
          </div>
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-control font-medium text-accent underline-offset-4 hover:underline">
              Show data
            </summary>
            <div className="mt-3 max-h-80 overflow-auto rounded-control border border-border">
              <table className="w-full text-left">
                <caption className="sr-only">{title}</caption>
                <thead className="bg-surface-2 text-xs uppercase tracking-wider text-muted">
                  <tr>
                    {table.headers.map((h) => (
                      <th key={h} scope="col" className="px-3 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {table.rows.map((row) => (
                    <tr key={String(row[0])}>
                      {row.map((cell, i) =>
                        i === 0 ? (
                          <th key={i} scope="row" className="px-3 py-2 font-normal text-text">
                            {cell}
                          </th>
                        ) : (
                          <td key={i} className="px-3 py-2 tabular-nums text-text">
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="rounded-control bg-surface-2 px-4 py-6 text-sm text-muted">{emptyMessage}</p>
      )}
    </Card>
  );
}
