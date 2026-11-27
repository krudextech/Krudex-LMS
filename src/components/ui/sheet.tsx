import type { ComponentProps, ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";
import { DialogCloseButton, overlayClasses } from "./dialog";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

type SheetSide = "right" | "left" | "bottom";

// "right" turns into a bottom sheet below 640px. Each side slides in from its edge via @starting-style.
const sides: Record<SheetSide, string> = {
  right:
    "max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[85dvh] max-sm:rounded-t-sheet max-sm:border-t " +
    "sm:inset-y-0 sm:right-0 sm:w-full sm:max-w-sm sm:border-l " +
    "max-sm:starting:data-[state=open]:translate-y-full sm:starting:data-[state=open]:translate-x-full",
  left:
    "inset-y-0 left-0 w-full max-w-xs border-r starting:data-[state=open]:-translate-x-full",
  bottom:
    "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-sheet border-t starting:data-[state=open]:translate-y-full",
};

type SheetContentProps = Omit<ComponentProps<typeof DialogPrimitive.Content>, "title"> & {
  title: string;
  description?: ReactNode;
  side?: SheetSide;
};

export function SheetContent({ title, description, side = "right", children, className, ...props }: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClasses} />
      <DialogPrimitive.Content
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto border-border bg-surface p-6 shadow-overlay",
          "transition-transform duration-[var(--duration-base)] ease-out",
          sides[side],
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
        <DialogCloseButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
