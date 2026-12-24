import type { ComponentProps } from "react";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-fg hover:bg-accent-hover",
  secondary: "border border-border bg-surface-2 text-text hover:border-border-strong",
  ghost: "text-text hover:bg-surface-2",
  danger: "border border-danger bg-surface text-danger hover:bg-danger-soft",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

type ButtonOwnProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
} & (
  | { asChild?: false; loading?: boolean }
  // A spinner would be a second child, which Slot cannot render.
  | { asChild: true; loading?: never }
);

export type ButtonProps = ComponentProps<"button"> & ButtonOwnProps;

export function Button({
  variant = "primary",
  size = "md",
  asChild,
  loading,
  className,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = cn(
    // max-w-full lets a long label truncate instead of widening its container.
    "relative inline-flex max-w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-pill font-medium",
    "transition-[color,background-color,border-color,transform,scale] duration-[var(--duration-fast)] ease-out active:scale-[0.97] motion-reduce:active:scale-100 aria-disabled:active:scale-100",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );

  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {/* Label stays in the layout (hidden, not removed) so the width does not change while loading. */}
      <span className={cn("inline-flex min-w-0 items-center gap-2", loading && "opacity-0")}>{children}</span>
      {loading && (
        <LoaderCircle
          strokeWidth={1.5}
          aria-hidden="true"
          className="absolute size-5 animate-spin motion-reduce:animate-none"
        />
      )}
    </button>
  );
}
