"use client";

// Client on purpose: as a server component it renders to a Tooltip before an `asChild` trigger around it (SheetTrigger) can add its click handler, so the click was lost.

import { cn } from "@/lib/cn";
import { Button, type ButtonProps } from "./button";
import { Tooltip } from "./tooltip";

type IconButtonProps = ButtonProps & {
  /** Accessible name; also shown as a tooltip. */
  label: string;
};

export function IconButton({ label, size = "md", variant = "ghost", className, ...props }: IconButtonProps) {
  return (
    <Tooltip content={label}>
      <Button
        {...props}
        variant={variant}
        size={size}
        aria-label={label}
        className={cn("px-0", { sm: "w-9", md: "w-10", lg: "w-12" }[size], className)}
      />
    </Tooltip>
  );
}
