import Link from "next/link";
import { ClipboardPenLine, Flag } from "lucide-react";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { PlanItem } from "../queries";
import { relativeDay } from "../schedule";

export function PlanStatus({ item }: { item: PlanItem }) {
  if (item.done) return <Badge variant={item.late ? "warning" : "success"}>{item.kind === "target" ? "Finished" : item.late ? "Handed in late" : "Handed in"}</Badge>;
  return item.late ? <Badge variant="danger">Overdue</Badge> : null;
}

export function PlanList({ items, today }: { items: PlanItem[]; today: string }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => {
        const Icon = item.kind === "target" ? Flag : ClipboardPenLine;
        return (
          <li key={item.key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            <Icon strokeWidth={1.5} aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={item.href} className="break-words text-sm font-medium text-text underline-offset-4 hover:underline">
                {item.title}
              </Link>
              {item.kind === "assignment" && <p className="break-words text-xs text-muted">{item.courseTitle}</p>}
              <p className="text-xs text-muted">
                {formatDate(item.day)}
                {!item.done && `, ${relativeDay(item.day, today)}`}
              </p>
            </div>
            <PlanStatus item={item} />
          </li>
        );
      })}
    </ul>
  );
}
