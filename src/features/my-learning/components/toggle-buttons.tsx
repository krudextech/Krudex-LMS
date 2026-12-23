"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Heart, LogOut } from "lucide-react";
import { Button, IconButton, useToast } from "@/components/ui";
import { ConfirmDialog } from "@/features/studio/components/confirm-dialog";
import type { ActionResult } from "@/lib/action";
import { cn } from "@/lib/cn";
import { leaveCourse, setBookmark, setSaved } from "../actions";

/** Flips at once and flips back if the server refuses. */
function useToggle(initial: boolean, save: (on: boolean) => Promise<ActionResult<null>>, failure: string) {
  const { toast } = useToast();
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, setPending] = useState(false);
  async function toggle() {
    const next = !on;
    setOn(next);
    setPending(true);
    const res = await save(next);
    setPending(false);
    if (res.ok) return router.refresh();
    setOn(!next);
    toast({ title: failure, description: res.error.message, variant: "danger" });
  }
  return { on, pending, toggle };
}

export function BookmarkButton({ lessonId, bookmarked }: { lessonId: string; bookmarked: boolean }) {
  const { on, pending, toggle } = useToggle(bookmarked, (next) => setBookmark(lessonId, next), "Couldn't update the bookmark");
  return (
    <IconButton label={on ? "Remove bookmark" : "Bookmark this lesson"} aria-pressed={on} aria-disabled={pending} onClick={() => !pending && void toggle()}>
      <Bookmark strokeWidth={1.5} aria-hidden="true" className={cn("size-5", on && "fill-accent text-accent")} />
    </IconButton>
  );
}

export function SaveCourseButton({ courseId, saved }: { courseId: string; saved: boolean }) {
  const { on, pending, toggle } = useToggle(saved, (next) => setSaved(courseId, next), "Couldn't update your saved courses");
  return (
    <Button variant="secondary" className="w-full" aria-pressed={on} aria-disabled={pending} onClick={() => !pending && void toggle()}>
      <Heart strokeWidth={1.5} aria-hidden="true" className={cn("size-5", on && "fill-accent text-accent")} />
      {on ? "Saved" : "Save for later"}
    </Button>
  );
}

export function LeaveCourseButton({ courseId, title }: { courseId: string; title: string }) {
  const { toast } = useToast();
  return (
    <ConfirmDialog
      danger
      title={`Leave ${title}?`}
      description="It disappears from My learning. Your progress, notes and code are kept, so if you enroll again you continue where you stopped."
      confirmLabel="Leave course"
      onConfirm={async () => {
        const res = await leaveCourse(courseId);
        if (res && !res.ok) toast({ title: "Couldn't leave the course", description: res.error.message, variant: "danger" });
      }}
      trigger={
        <Button variant="ghost" size="sm">
          <LogOut strokeWidth={1.5} aria-hidden="true" className="size-4" />
          Leave course
        </Button>
      }
    />
  );
}
