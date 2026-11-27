import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const memory = new Map<string, boolean>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

function readPref(key: string, fallback: boolean): boolean {
  if (memory.has(key)) return memory.get(key)!;
  try {
    const stored = localStorage.getItem(key);
    if (stored !== null) return stored === "1";
  } catch {
    // Storage can be blocked (private mode); the in-memory value still works for this session.
  }
  return fallback;
}

/**
 * A boolean layout preference that survives lesson-to-lesson navigation (the player remounts per lesson).
 * Server and first client render use `fallback`, so hydration never mismatches.
 */
export function usePref(key: string, fallback: boolean): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(subscribe, () => readPref(key, fallback), () => fallback);
  const set = useCallback(
    (next: boolean) => {
      memory.set(key, next);
      try {
        localStorage.setItem(key, next ? "1" : "0");
      } catch {
        // See readPref.
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );
  return [value, set];
}

export function useMediaQuery(query: string): boolean {
  const subscribeQuery = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribeQuery, () => window.matchMedia(query).matches, () => false);
}
