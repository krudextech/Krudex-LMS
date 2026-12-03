"use client";

import { useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { Toast as ToastPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

export type ToastVariant = "neutral" | "success" | "danger";

type ToastInput = { title: string; description?: string; variant?: ToastVariant };
type ToastItem = ToastInput & { id: number; variant: ToastVariant; open: boolean };

// A module-level store lets any client code call toast() without a provider around it.
// The server snapshot is always empty, so nothing is shared between requests.
const EMPTY: ToastItem[] = [];
let items: ToastItem[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function setItems(next: ToastItem[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

function toast(input: ToastInput) {
  // Closed items stay in the list until their exit animation finishes; the next toast sweeps them out.
  setItems([...items.filter((item) => item.open), { variant: "neutral", ...input, id: nextId++, open: true }]);
}

function dismiss(id: number) {
  setItems(items.map((item) => (item.id === id ? { ...item, open: false } : item)));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useToast() {
  return { toast, dismiss };
}

const icons = { neutral: Info, success: CircleCheck, danger: CircleAlert } as const;
const iconColors: Record<ToastVariant, string> = {
  neutral: "text-muted",
  success: "text-success",
  danger: "text-danger",
};

/** Mount once near the root of the app. Toasts are announced politely (aria-live="polite"). */
export function Toaster() {
  const current = useSyncExternalStore(subscribe, () => items, () => EMPTY);

  return (
    <ToastPrimitive.Provider swipeDirection="right" duration={6000} label="Notifications">
      {current.map(({ id, title, description, variant, open }) => {
        const Icon = icons[variant];
        return (
          <ToastPrimitive.Root
            key={id}
            type="background"
            open={open}
            onOpenChange={(next) => {
              if (!next) dismiss(id);
            }}
            className={cn(
              "flex items-start gap-3 rounded-card border border-border bg-surface p-4 shadow-raised",
              "krx-toast",
            )}
          >
            <Icon strokeWidth={1.5} aria-hidden="true" className={cn("size-5 shrink-0", iconColors[variant])} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <ToastPrimitive.Title className="text-sm font-medium text-text">{title}</ToastPrimitive.Title>
              {description && (
                <ToastPrimitive.Description className="text-sm text-muted">{description}</ToastPrimitive.Description>
              )}
            </div>
            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="-m-1 rounded-control p-1 text-muted hover:bg-surface-2 hover:text-text"
            >
              <X strokeWidth={1.5} aria-hidden="true" className="size-5" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport className="fixed bottom-0 right-0 z-60 m-0 flex w-full max-w-sm list-none flex-col gap-3 p-4 outline-none" />
    </ToastPrimitive.Provider>
  );
}
