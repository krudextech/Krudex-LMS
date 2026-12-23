import type { Sentence } from "../narration";
import type { Step } from "../types";
import type { Story } from "./stories";

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

/** 0 to 999,999 in words. The voice reads digits unreliably. */
export function inWords(n: number): string {
  if (n >= 1000) return `${inWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${inWords(n % 1000)}` : ""}`;
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${inWords(n % 100)}` : ""}`;
  if (n >= 20) return `${TENS[Math.floor(n / 10) - 2]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
  return ONES[n];
}

/** What is said during each shot, sentence by sentence. The sentence on screen keeps its digits. */
export const narrateStory = (story: Story): Sentence[][] =>
  story.shots.map((shot) =>
    shot.say.split(/(?<=[.?!])\s+/).map((text) => ({ text, speech: text.replace(/\d[\d,]*\d|\d/g, (n) => inWords(Number(n.replaceAll(",", "")))) })),
  );

export const storySteps = (story: Story): Step[] => story.shots.map(({ say, art, nodes = [], edges }) => ({ caption: say, nodes, edges, art }));
