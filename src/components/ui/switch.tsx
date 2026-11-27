import { useId, type ComponentProps, type ReactNode } from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root> & { label: ReactNode };

export function Switch({ label, id: idProp, className, ...props }: SwitchProps) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <div className="flex items-center gap-3">
      <SwitchPrimitive.Root
        id={id}
        className={cn(
          "inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-muted p-1",
          "transition-colors duration-[var(--duration-fast)] ease-out",
          "data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            "block size-4 rounded-full bg-surface",
            "transition-transform duration-[var(--duration-fast)] ease-out data-[state=checked]:translate-x-4",
          )}
        />
      </SwitchPrimitive.Root>
      <label htmlFor={id} className="min-w-0 text-base text-text">
        {label}
      </label>
    </div>
  );
}
