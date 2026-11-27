import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our token-backed radius and shadow names so `rounded-full` can override `rounded-control`.
const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ["control", "card", "sheet"], shadow: ["raised", "overlay"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
