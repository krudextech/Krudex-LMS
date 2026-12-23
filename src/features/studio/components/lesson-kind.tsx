import { ClipboardList, CodeXml, FileText, ListChecks, Video, type LucideIcon } from "lucide-react";

export const LESSON_KIND: Record<string, { label: string; Icon: LucideIcon }> = {
  video: { label: "Video", Icon: Video },
  article: { label: "Article", Icon: FileText },
  quiz: { label: "Quiz", Icon: ListChecks },
  code: { label: "Coding exercise", Icon: CodeXml },
  assignment: { label: "Assignment", Icon: ClipboardList },
};

export function KindIcon({ kind, className }: { kind: string; className?: string }) {
  const Icon = (LESSON_KIND[kind] ?? LESSON_KIND.article).Icon;
  return <Icon strokeWidth={1.5} aria-hidden="true" className={className ?? "size-5 shrink-0 text-muted"} />;
}
