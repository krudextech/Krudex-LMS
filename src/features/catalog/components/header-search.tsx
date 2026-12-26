"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Button, Dialog, DialogContent, DialogTrigger, Input, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration, topicAndLevel } from "@/lib/format";
import { quickSearch, type QuickSearch } from "../actions";
import { catalogHref } from "../schemas";
import { CategoryIcon } from "./category-icon";

const TYPING_PAUSE_MS = 200;

const noSubscription = () => () => {};
const shortcutLabel = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K");

/** Course search from any page: an icon on small screens, a field from 1024px up, and Ctrl or Cmd + K. */
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const shortcut = useSyncExternalStore(noSubscription, shortcutLabel, () => "");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Browser autofill sends a "keydown" that has no `key`, whatever the type says.
      if (e.key?.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center gap-2 rounded-control text-sm text-text hover:bg-surface-2",
            "lg:w-48 lg:justify-start lg:border lg:border-border lg:bg-surface lg:px-3 lg:text-muted lg:hover:border-border-strong lg:hover:text-text",
          )}
        >
          <Search strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 lg:size-4" />
          <span className="max-lg:sr-only">Search courses</span>
          <kbd aria-hidden="true" className="ml-auto font-sans text-xs max-lg:hidden">
            {shortcut}
          </kbd>
        </button>
      </DialogTrigger>
      {/* Fixed to the top, so the field stays put while the results below it grow and shrink. */}
      <DialogContent title="Search courses" className="top-4 max-w-xl translate-y-0 sm:top-20">
        <SearchPanel onLeave={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SearchPanel({ onLeave }: { onLeave: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [shown, setShown] = useState<{ q: string; data: QuickSearch | null } | null>(null);
  const q = text.trim();

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(
      () => {
        quickSearch(q).then(
          (res) => !stale && setShown({ q, data: res.ok ? res.data : null }),
          () => !stale && setShown({ q, data: null }),
        );
      },
      q ? TYPING_PAUSE_MS : 0,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  const data = shown?.data;
  const current = shown?.q === q;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <form
        role="search"
        action="/courses"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(catalogHref({ q: q || undefined }));
          onLeave();
        }}
      >
        <Input
          type="search"
          name="q"
          maxLength={100}
          autoComplete="off"
          aria-label="Course, topic or skill"
          placeholder="Course, topic or skill"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit">Search</Button>
      </form>

      <p role="status" className={cn("text-sm text-muted", !(current && (!data || q)) && "sr-only")}>
        {!current ? "" : !data ? "Search isn't responding. Press Search to open the full catalog." : q ? resultLine(data.total, q) : ""}
      </p>

      {!shown && (
        <div aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {data && data.topics.length > 0 && !q && (
        <section aria-labelledby="search-topics" className="flex flex-col gap-2">
          <h3 id="search-topics" className="text-sm font-medium text-muted">
            Topics
          </h3>
          <ul className="grid grid-cols-2 gap-2">
            {data.topics.map((topic) => (
              <li key={topic.slug}>
                <Link
                  href={catalogHref({ category: topic.slug })}
                  onClick={onLeave}
                  className="flex h-full items-center gap-2 rounded-control border border-border p-2 text-sm font-medium text-text hover:border-border-strong hover:bg-surface-2"
                >
                  <CategoryIcon glyph={topic.glyph} />
                  {topic.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.courses.length > 0 && (
        <section aria-labelledby="search-courses" className="flex flex-col gap-2">
          <h3 id="search-courses" className={cn("text-sm font-medium text-muted", q && "sr-only")}>
            {q ? "Matching courses" : "Popular courses"}
          </h3>
          <ul className="-mx-2 flex flex-col">
            {data.courses.map((course) => (
              <li key={course.slug}>
                <Link href={`/courses/${course.slug}`} onClick={onLeave} className="flex flex-col rounded-control px-2 py-2 hover:bg-surface-2">
                  <span className="font-medium text-text">{course.title}</span>
                  <span className="text-sm text-muted">
                    {topicAndLevel(course.topic, course.level)}
                    {course.durationSec ? `, ${formatDuration(course.durationSec)}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && (
        <Link
          href={catalogHref({ q: q || undefined })}
          onClick={onLeave}
          className="inline-flex items-center gap-2 self-start text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          {q && data.total > 0 ? "See these in the catalog" : "Browse all courses"}
          <ArrowRight strokeWidth={1.5} aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}

function resultLine(total: number, q: string) {
  if (total === 0) return `No courses match “${q}”. Try a shorter word or a topic.`;
  return total === 1 ? "1 course" : `${total} courses`;
}
