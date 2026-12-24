"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { THEME_COOKIE, type ThemeChoice } from "@/lib/theme";

export const THEME_OPTIONS = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// The <html data-theme> attribute is the source of truth, so the control also follows changes made elsewhere.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function getSnapshot(): ThemeChoice {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

const getServerSnapshot = (): ThemeChoice => "system";

export function applyTheme(choice: ThemeChoice) {
  if (choice === "system") {
    document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    delete document.documentElement.dataset.theme;
  } else {
    document.cookie = `${THEME_COOKIE}=${choice}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    document.documentElement.dataset.theme = choice;
  }
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function ThemeSwitcher() {
  const theme = useTheme();

  return (
    <RadioGroup.Root
      aria-label="Theme"
      value={theme}
      onValueChange={(value) => applyTheme(value as ThemeChoice)}
      className="inline-flex rounded-control border border-border-strong bg-surface p-1"
    >
      {THEME_OPTIONS.map(({ value, label, Icon }) => (
        <RadioGroup.Item
          key={value}
          value={value}
          className="inline-flex h-8 items-center gap-2 rounded-control px-3 text-sm font-medium text-muted hover:text-text data-[state=checked]:bg-accent-soft data-[state=checked]:text-accent"
        >
          <Icon strokeWidth={1.5} aria-hidden="true" className="size-4" />
          {label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
