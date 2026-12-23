import { dsaStories } from "./cartoon/dsa-stories";
import { dsaFilm, narrateStory } from "./cartoon/narration";
import { stories } from "./cartoon/stories";

/** The narration as lesson text, so the lesson also works without sound or video (and for screen readers). */
export function transcript(key: string): string {
  const story = stories[key] ?? dsaStories[key];
  if (!story) throw new Error(`No animation named ${key} in scripts/animations/cartoon/`);
  const said = stories[key] ? narrateStory(story) : dsaFilm(key).said;
  return `${story.intro}\n\n### What the video says\n\n${said.map((step) => `- ${step.map((s) => s.text).join(" ")}`).join("\n")}`;
}
