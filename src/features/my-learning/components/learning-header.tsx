import { NavLink } from "@/components/shell/nav-link";

const tabs = [
  { href: "/my-learning", label: "Courses" },
  { href: "/grades", label: "Grades" },
  { href: "/notes", label: "Notes" },
  { href: "/saved", label: "Saved" },
];

export function LearningHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">{title}</h1>
        <p className="text-muted">{description}</p>
      </div>
      <nav aria-label="My learning" className="flex gap-1 overflow-x-auto border-b border-border pb-2">
        {tabs.map((t) => (
          <NavLink key={t.href} href={t.href} variant="top" className="shrink-0">
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
