import { narrateStory } from "./cartoon/narration";
import { stories } from "./cartoon/stories";
import { narrate } from "./narration";
import { scenes } from "./scenes";

/** The narration as lesson text, so the lesson also works without sound or video (and for screen readers). */
export function transcript(key: string): string {
  const story = stories[key];
  const scene = scenes[key];
  if (!story && !scene) throw new Error(`No animation named ${key} in scripts/animations/`);
  const said = story ? narrateStory(story) : narrate(key, scene.build().map((s) => s.caption));
  return `${(story ?? scene).intro}\n\n### What the video says\n\n${said.map((step) => `- ${step.map((s) => s.text).join(" ")}`).join("\n")}`;
}
