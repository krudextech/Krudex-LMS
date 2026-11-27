import { useId, type ComponentProps, type ReactNode } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

/** Pass `aria-label` or `aria-labelledby` so the group is named. */
export function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root className={cn("flex flex-col gap-3", className)} {...props} />;
}

type RadioGroupItemProps = ComponentProps<typeof RadioGroupPrimitive.Item> & { label: ReactNode };

export function RadioGroupItem({ label, id: idProp, className, ...props }: RadioGroupItemProps) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <div className="flex items-start gap-3">
      <RadioGroupPrimitive.Item
        id={id}
        className={cn(
          "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border border-muted bg-surface",
          "data-[state=checked]:border-accent data-[state=checked]:bg-accent",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator className="block size-2 rounded-full bg-accent-fg" />
      </RadioGroupPrimitive.Item>
      <label htmlFor={id} className="min-w-0 text-base text-text">
        {label}
      </label>
    </div>
  );
}
