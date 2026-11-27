import { Card } from "@/components/ui";

/** One primary number with its label above (PLAN B.4). Render inside a <dl>. */
export function StatCard({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <dt className="text-xs font-medium uppercase tracking-wider text-muted">{label}</dt>
      <dd className="flex flex-col gap-1">
        <span className="font-display text-3xl text-text">{value}</span>
        {caption && <span className="text-sm text-muted">{caption}</span>}
      </dd>
    </Card>
  );
}
