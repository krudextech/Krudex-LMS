"use client";

import { useTransition, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { staggerProps } from "@/lib/motion";
import { markAllRead, markRead } from "../actions";

type RowProps = {
  id: string;
  title: string;
  body: string | null;
  /** Same-site path, or null. */
  href: string | null;
  unread: boolean;
  /** Formatted on the server so it can't differ between the server and browser render. */
  timeLabel: string;
  createdAt: string;
  /** Position in the list, for the first-paint stagger. */
  index: number;
};

export function NotificationRow({ id, title, body, href, unread, timeLabel, createdAt, index }: RowProps) {
  const stagger = staggerProps(index);
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function run(then?: () => void) {
    startTransition(async () => {
      const res = await markRead(id);
      if (!res.ok) {
        toast({ title: "Couldn't mark it as read", description: res.error.message, variant: "danger" });
        return;
      }
      then?.();
    });
  }

  function open(e: MouseEvent<HTMLAnchorElement>) {
    if (!unread || !href) return;
    // Leave new-tab clicks to the browser, but still mark the notification read.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      void markRead(id);
      return;
    }
    e.preventDefault();
    run(() => router.push(href));
  }

  return (
    <li style={stagger.style} className={cn("flex min-w-0 items-start gap-3 px-4 py-4 sm:px-6", stagger.className)}>
      <span aria-hidden="true" className={cn("mt-2 size-2 shrink-0 rounded-full", unread ? "bg-accent" : "bg-transparent")} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn("break-words text-text", unread ? "font-semibold" : "font-medium")}>
          {unread && <span className="sr-only">Unread: </span>}
          {href ? (
            <Link href={href} onClick={open} className="underline-offset-4 hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </p>
        {body && <p className="break-words text-sm text-muted">{body}</p>}
        <p className="text-xs text-muted">
          <time dateTime={createdAt}>{timeLabel}</time>
        </p>
      </div>
      {unread && (
        <Button variant="ghost" size="sm" loading={pending} onClick={() => run()} className="shrink-0">
          Mark as read<span className="sr-only">: {title}</span>
        </Button>
      )}
    </li>
  );
}

export function MarkAllReadButton() {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await markAllRead();
          if (!res.ok) toast({ title: "Couldn't mark them as read", description: res.error.message, variant: "danger" });
        })
      }
    >
      Mark all as read
    </Button>
  );
}
