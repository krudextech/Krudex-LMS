import type { ReactNode } from "react";

export function PageHeader({ title, description }: { title: string; description: ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-3xl">{title}</h1>
      <p className="max-w-prose text-muted">{description}</p>
    </header>
  );
}

export function PageFrame({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">{children}</div>;
}
