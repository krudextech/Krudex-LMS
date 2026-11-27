import { useId, type ComponentProps, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & { label: ReactNode };

export function Checkbox({ label, id: idProp, className, ...props }: CheckboxProps) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <div className="flex items-start gap-3">
      <CheckboxPrimitive.Root
        id={id}
        className={cn(
          "mt-1 flex size-5 shrink-0 items-center justify-center rounded-control border border-muted bg-surface text-accent-fg",
          "data-[state=checked]:border-accent data-[state=checked]:bg-accent",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator>
          <Check strokeWidth={2} aria-hidden="true" className="size-4" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={id} className="min-w-0 text-base text-text">
        {label}
      </label>
    </div>
  );
}
