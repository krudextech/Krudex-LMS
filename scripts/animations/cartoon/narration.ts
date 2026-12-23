import { narrate, speakable, type Sentence } from "../narration";
import { scenes } from "../scenes";
import type { Board, Step } from "../types";
import { dsaStories } from "./dsa-stories";
import { on, place, type Story } from "./kit";

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

/** 0 to 999,999 in words. The voice reads digits unreliably. */
export function inWords(n: number): string {
  if (n >= 1000) return `${inWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${inWords(n % 1000)}` : ""}`;
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${inWords(n % 100)}` : ""}`;
  if (n >= 20) return `${TENS[Math.floor(n / 10) - 2]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
  return ONES[n];
}

const digitsToWords = (text: string) => text.replace(/\d[\d,]*\d|\d/g, (n) => inWords(Number(n.replaceAll(",", ""))));

/** What is said during each shot, sentence by sentence. The sentence on screen keeps its digits. */
export const narrateStory = (story: Story): Sentence[][] =>
  story.shots.map((shot) =>
    shot.say.split(/(?<=[.?!])\s+/).map((text) => ({ text, speech: digitsToWords(text) })),
  );

export const storySteps = (story: Story): Step[] => story.shots.map(({ say, art, nodes = [], edges }) => ({ caption: say, nodes, edges, art }));

/** The blackboard in art.ts is free from (90, 160) to (1075, 548). */
const BOARD = { x: 90, y: 160, w: 985, h: 388 };

/** Fits everything a scene ever shows onto the blackboard, at one size, so nothing jumps between its steps. */
function fitToBoard(steps: Step[]): Board {
  const boxes = steps.flatMap((s) => [
    ...s.nodes.map((n) => [n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2]),
    ...(s.labels ?? []).map(({ x, y, text, size = 26, align }) => {
      const w = text.length * size * 0.55;
      const left = align === "left" ? x : x - w / 2;
      return [left, y - size * 0.6, left + w, y + size * 0.6];
    }),
  ]);
  const [x0, y0] = [0, 1].map((k) => Math.min(...boxes.map((b) => b[k])));
  const [x1, y1] = [2, 3].map((k) => Math.max(...boxes.map((b) => b[k])));
  return { from: [(x0 + x1) / 2, (y0 + y1) / 2], to: [BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2], scale: Math.min(1, BOARD.w / (x1 - x0), BOARD.h / (y1 - y0)) };
}

/** A DSA video: a story from everyday life, then the algorithm on the blackboard, computed step by step in scenes.ts. */
export function dsaFilm(key: string): { title: string; steps: Step[]; said: Sentence[][] } {
  const story = dsaStories[key];
  const scene = scenes[key];
  if (!story || !scene) throw new Error(`${key} needs a story in cartoon/dsa-stories.ts and a scene in scenes.ts`);
  const steps = scene.build();
  const board = fitToBoard(steps);
  const lesson = steps.map((s, i): Step => ({ ...s, board, art: [place("classroom"), on("meera", 1165, { id: "teacher", flip: true, pose: i % 2 ? "talk" : "point" })] }));
  const said = narrate(key, steps.map((s) => s.caption)).map((step) => step.map(({ text }) => ({ text, speech: digitsToWords(speakable(text)) })));
  return { title: story.title, steps: [...storySteps(story), ...lesson], said: [...narrateStory(story), ...said] };
}
