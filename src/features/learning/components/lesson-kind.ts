import { CirclePlay, ClipboardPenLine, CodeXml, FileText, ListChecks, type LucideIcon } from "lucide-react";
import type { PlayerLesson } from "../queries";

export const LESSON_KIND: Record<PlayerLesson["kind"], { label: string; Icon: LucideIcon }> = {
  video: { label: "Video", Icon: CirclePlay },
  article: { label: "Article", Icon: FileText },
  quiz: { label: "Quiz", Icon: ListChecks },
  code: { label: "Coding exercise", Icon: CodeXml },
  assignment: { label: "Assignment", Icon: ClipboardPenLine },
};
