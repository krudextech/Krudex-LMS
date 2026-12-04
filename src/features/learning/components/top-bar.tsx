import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Focus, Keyboard, Menu, NotebookPen, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button, IconButton, ProgressBar } from "@/components/ui";
import { lessonsLabel } from "@/lib/format";

type TopBarProps = {
  courseSlug: string;
  courseTitle: string;
  progress: { done: number; total: number };
  prevHref: string | null;
  nextHref: string | null;
  railVisible: boolean;
  onCurriculum: () => void;
  showNotes: boolean;
  notesActive: boolean;
  notesLabel: string;
  onNotes: () => void;
  focusMode: boolean;
  onFocus: () => void;
  onShortcuts: () => void;
};

function NavButton({ href, direction }: { href: string | null; direction: "prev" | "next" }) {
  const prev = direction === "prev";
  const label = prev ? "Previous lesson" : "Next lesson";
  const Icon = prev ? ChevronLeft : ChevronRight;
  const content = (
    <>
      {prev && <Icon strokeWidth={1.5} aria-hidden="true" className="size-5" />}
      <span className="max-lg:sr-only">{prev ? "Previous" : "Next"}</span>
      {!prev && <Icon strokeWidth={1.5} aria-hidden="true" className="size-5" />}
    </>
  );
  if (!href) {
    return (
      <Button variant="secondary" size="sm" disabled aria-label={label}>
        {content}
      </Button>
    );
  }
  return (
    <Button asChild variant="secondary" size="sm">
      <Link href={href} aria-label={label} title={`${label} (${prev ? "J" : "K"})`}>
        {content}
      </Link>
    </Button>
  );
}

export function TopBar(props: TopBarProps) {
  const { progress } = props;
  const progressLabel = lessonsLabel(progress.done, progress.total);
  const max = Math.max(1, progress.total);
  const RailIcon = props.railVisible ? PanelLeftClose : PanelLeftOpen;

  return (
    <header className="shrink-0 border-b border-border bg-surface">
      <div className="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <IconButton label="Curriculum" size="sm" onClick={props.onCurriculum} className="lg:hidden" aria-haspopup="dialog">
          <Menu strokeWidth={1.5} aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton
          label={props.railVisible ? "Hide curriculum" : "Show curriculum"}
          size="sm"
          onClick={props.onCurriculum}
          aria-pressed={props.railVisible}
          className="max-lg:hidden"
        >
          <RailIcon strokeWidth={1.5} aria-hidden="true" className="size-5" />
        </IconButton>

        <Link
          href={`/courses/${props.courseSlug}`}
          title={props.courseTitle}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-control py-1 text-sm font-medium text-text hover:text-accent"
        >
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only">Back to course: </span>
          <span className="truncate">{props.courseTitle}</span>
        </Link>

        <ProgressBar value={progress.done} max={max} label={progressLabel} showLabel className="hidden w-44 shrink-0 md:flex" />

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NavButton href={props.prevHref} direction="prev" />
          <NavButton href={props.nextHref} direction="next" />
          {props.showNotes && (
            <IconButton
              label={props.notesLabel}
              size="sm"
              variant={props.notesActive ? "secondary" : "ghost"}
              onClick={props.onNotes}
              aria-pressed={props.notesActive}
            >
              <NotebookPen strokeWidth={1.5} aria-hidden="true" className="size-5" />
            </IconButton>
          )}
          <IconButton
            label="Focus mode"
            size="sm"
            variant={props.focusMode ? "secondary" : "ghost"}
            onClick={props.onFocus}
            aria-pressed={props.focusMode}
            className="max-lg:hidden"
          >
            <Focus strokeWidth={1.5} aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton label="Keyboard shortcuts" size="sm" onClick={props.onShortcuts} className="max-lg:hidden">
            <Keyboard strokeWidth={1.5} aria-hidden="true" className="size-5" />
          </IconButton>
        </div>
      </div>
      <div className="px-4 pb-2 md:hidden">
        <ProgressBar value={progress.done} max={max} label={progressLabel} showLabel />
      </div>
    </header>
  );
}
