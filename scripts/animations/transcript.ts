import { scenes } from "./scenes";

/** The animation's captions as lesson text, so the lesson also works without watching (and for screen readers). */
export function transcript(key: string): string {
  const scene = scenes[key];
  if (!scene) throw new Error(`No animation named ${key} in scripts/animations/scenes.ts`);
  const lines = scene.build().map((s) => s.caption).filter((c, i, all) => c && c !== all[i - 1]);
  return `${scene.intro}\n\n### What the animation shows\n\n${lines.map((l) => `- ${l}`).join("\n")}`;
}
