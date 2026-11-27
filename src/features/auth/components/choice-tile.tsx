import type { ReactNode } from "react";
import { Check } from "lucide-react";

type ChoiceTileProps = {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: ReactNode;
  children: ReactNode;
  hint?: string;
};

/** A real checkbox or radio wearing a tile: native keyboard and screen reader behaviour, custom look. */
export function ChoiceTile({ type, name, value, checked, onChange, icon, children, hint }: ChoiceTileProps) {
  return (
    <label
      className={
        "flex min-w-0 cursor-pointer items-center gap-3 rounded-card border border-border-strong bg-surface p-4 hover:bg-surface-2 " +
        "has-[:checked]:border-accent has-[:checked]:bg-accent-soft " +
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]"
      }
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      {icon}
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium text-text">{children}</span>
        {hint && <span className="text-sm text-muted">{hint}</span>}
      </span>
      <Check strokeWidth={2} aria-hidden="true" className="ml-auto hidden size-4 shrink-0 text-accent peer-checked:block" />
    </label>
  );
}
