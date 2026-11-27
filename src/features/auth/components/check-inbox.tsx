"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui";

/** Confirmation state shown in place of a form once an email has been sent. Moves focus to the heading. */
export function CheckInbox({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="flex flex-col items-start gap-4">
      <MailCheck strokeWidth={1.5} aria-hidden="true" className="size-8 text-accent" />
      <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold text-text focus:outline-none">
        {title}
      </h1>
      <p className="text-sm text-muted">{children}</p>
      <Button variant="secondary" onClick={onBack}>
        Use a different email
      </Button>
    </div>
  );
}
