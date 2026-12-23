import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { isLate } from "../schedule";

/** Due date of an assignment. Late work is accepted; it is only marked. */
export function DueNote({ dueDay, submittedAt }: { dueDay: string; submittedAt: string | null }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <CalendarClock strokeWidth={1.5} aria-hidden="true" className="size-4" />
      Due {formatDate(dueDay)}.{!submittedAt && " You can still hand it in later; it will be marked late."}
      {submittedAt && isLate(submittedAt, dueDay) && <Badge variant="warning">Handed in late</Badge>}
    </p>
  );
}
