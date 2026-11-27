"use client";

type Choice = "light" | "dark" | "system";

/** Dev-only: flips data-theme on <html> so the art can be checked in both palettes without touching the stored theme cookie. */
function setTheme(choice: Choice) {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", choice);
}

const CHOICES: readonly Choice[] = ["light", "dark", "system"];

export function ThemeToggle() {
  return (
    <div role="group" aria-label="Preview theme" className="inline-flex gap-1 rounded-card border border-border bg-surface p-1">
      {CHOICES.map((choice) => (
        <button
          key={choice}
          type="button"
          onClick={() => setTheme(choice)}
          className="rounded-control px-3 py-1 text-sm capitalize text-text hover:bg-surface-2"
        >
          {choice}
        </button>
      ))}
    </div>
  );
}
