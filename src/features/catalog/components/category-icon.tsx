import { Binary, Briefcase, Code, Database, LayoutDashboard, Palette, PenLine, Shapes, type LucideIcon } from "lucide-react";

// categories.glyph holds a Lucide icon name; unknown names fall back to a neutral icon.
const GLYPHS: Record<string, LucideIcon> = {
  binary: Binary,
  database: Database,
  palette: Palette,
  code: Code,
  "layout-dashboard": LayoutDashboard,
  "pen-line": PenLine,
  briefcase: Briefcase,
};

export function CategoryIcon({ glyph }: { glyph: string }) {
  const Icon = GLYPHS[glyph] ?? Shapes;
  return <Icon strokeWidth={1.5} aria-hidden="true" className="size-6 shrink-0 text-accent" />;
}
