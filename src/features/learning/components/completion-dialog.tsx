"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCourseComplete } from "@/components/art";
import { Button, Dialog, DialogContent } from "@/components/ui";
import { cn } from "@/lib/cn";

/** The badge's strokes draw in; the duration token is 0 under reduced motion, so it simply appears. */
function DrawnBadge() {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <BadgeCourseComplete
      earned
      title="Course complete badge"
      className={cn(
        "size-32",
        "[&_g_*]:[stroke-dasharray:400] [&_g_*]:transition-[stroke-dashoffset] [&_g_*]:duration-[var(--duration-slow)] [&_g_*]:ease-out",
        drawn ? "[&_g_*]:[stroke-dashoffset:0]" : "[&_g_*]:[stroke-dashoffset:400]",
      )}
    />
  );
}

export function CompletionDialog({ open, onOpenChange, courseTitle }: { open: boolean; onOpenChange: (open: boolean) => void; courseTitle: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`You completed ${courseTitle}`}
        description="Every lesson is done, and your certificate is ready."
        footer={
          <>
            <Button asChild variant="secondary">
              <Link href="/dashboard">Back to dashboard</Link>
            </Button>
            <Button asChild>
              <Link href="/certificates">View your certificate</Link>
            </Button>
          </>
        }
      >
        <DrawnBadge />
      </DialogContent>
    </Dialog>
  );
}
