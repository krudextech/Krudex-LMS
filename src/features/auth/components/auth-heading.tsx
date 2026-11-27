import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-display text-2xl font-semibold text-text">{title}</h1>
      {children && <p className="text-sm text-muted">{children}</p>}
    </div>
  );
}
