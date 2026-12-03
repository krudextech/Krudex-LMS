import { Badge, type BadgeVariant } from "@/components/ui";

const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Draft", variant: "neutral" },
  in_review: { label: "In review", variant: "warning" },
  published: { label: "Published", variant: "success" },
  archived: { label: "Archived", variant: "neutral" },
};

export const STATUS_LABEL = (status: string) => STATUS[status]?.label ?? status;

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, variant: "neutral" as const };
  return <Badge dot variant={s.variant}>{s.label}</Badge>;
}
