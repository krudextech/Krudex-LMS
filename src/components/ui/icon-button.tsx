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
        className={cn("px-0", size === "sm" ? "w-8" : "w-10", className)}
      />
    </Tooltip>
  );
}
