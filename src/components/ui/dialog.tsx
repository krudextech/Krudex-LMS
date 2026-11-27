import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const overlayClasses =
  "fixed inset-0 z-50 bg-overlay transition-opacity duration-[var(--duration-base)] ease-out " +
  "starting:data-[state=open]:opacity-0";

/** Top-right close control shared by Dialog and Sheet. A plain button: a tooltip here would pop open when focus lands on it. */
export function DialogCloseButton() {
  return (
    <DialogPrimitive.Close asChild>
      <Button variant="ghost" size="sm" aria-label="Close" className="absolute right-3 top-3 w-8 px-0">
        <X strokeWidth={1.5} aria-hidden="true" className="size-5" />
      </Button>
    </DialogPrimitive.Close>
  );
}

type DialogContentProps = Omit<ComponentProps<typeof DialogPrimitive.Content>, "title"> & {
  title: string;
  description?: ReactNode;
  /** Action row under the body, e.g. Cancel and Confirm. */
  footer?: ReactNode;
};

export function DialogContent({ title, description, footer, children, className, ...props }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClasses} />
      <DialogPrimitive.Content
        // Radix warns when no description exists; opt out explicitly when none is given.
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4",
          "overflow-y-auto rounded-sheet border border-border bg-surface p-6 shadow-overlay",
          "transition-opacity duration-[var(--duration-base)] ease-out starting:data-[state=open]:opacity-0",
          className,
        )}
        {...props}
      >
        <div className="flex flex-col gap-2 pr-8">
          <DialogPrimitive.Title className="text-xl font-semibold text-text">{title}</DialogPrimitive.Title>
          {description && (
            <DialogPrimitive.Description className="text-sm text-muted">{description}</DialogPrimitive.Description>
          )}
        </div>
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-3">{footer}</div>}
        <DialogCloseButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
