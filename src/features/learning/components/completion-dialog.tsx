"use client";

import Link from "next/link";
import { CertificateBorder } from "@/components/art";
import { X_LEFT, X_RIGHT } from "@/components/shell/wordmark";
import { Button, Dialog, DialogContent } from "@/components/ui";

type CompletionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  learnerName: string;
  coverSeed: number;
};

/** The split X draws in as two outlines (~360 ms), then the fills fade over them. Static under reduced motion. */
function SplitXSeal() {
  const fill = "motion-reduce:[animation:none] [animation:krx-fade_200ms_var(--ease-out)_300ms_both]";
  return (
    <svg data-split-x viewBox="0 0 100 100" aria-hidden="true" focusable="false" className="krx-draw size-9 shrink-0 sm:size-12">
      <g fill="none" strokeWidth="3" strokeLinejoin="round" className="[--krx-draw-duration:300ms]">
        <polygon points={X_RIGHT} pathLength={1} stroke="var(--text)" className="[--krx-delay:60ms]" />
        <polygon points={X_LEFT} pathLength={1} stroke="var(--brand-blue)" />
      </g>
      {/* Light first, blue on top where they cross, as in the logo. */}
      <polygon points={X_RIGHT} fill="var(--text)" className={fill} />
      <polygon points={X_LEFT} fill="var(--brand-blue)" className={fill} />
    </svg>
  );
}

export function CompletionDialog({ open, onOpenChange, courseTitle, learnerName, coverSeed }: CompletionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xl"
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
        <div data-certificate-preview aria-hidden="true" className="relative aspect-[1123/794] w-full">
          <CertificateBorder seed={coverSeed} className="absolute inset-0 size-full" />
          <div className="absolute inset-x-[11%] inset-y-[13%] flex min-w-0 flex-col items-center justify-center gap-1 text-center">
            <p className="text-xs uppercase tracking-widest text-muted">Certificate of completion</p>
            <p className="line-clamp-1 break-words font-display text-xl">{learnerName}</p>
            <p className="text-xs text-muted">has completed</p>
            <p className="line-clamp-2 break-words text-sm font-semibold">{courseTitle}</p>
            <SplitXSeal />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
