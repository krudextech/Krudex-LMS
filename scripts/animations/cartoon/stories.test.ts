import { describe, expect, it } from "vitest";
import { createArt } from "./art";
import { scenes } from "../scenes";
import { dsaStories } from "./dsa-stories";
import { dsaFilm, inWords, narrateStory } from "./narration";
import { stories } from "./stories";

describe("inWords", () => {
  it.each([[0, "zero"], [42, "forty-two"], [203, "two hundred and three"], [1000, "one thousand"], [50_120, "fifty thousand one hundred and twenty"], [300_000, "three hundred thousand"]])("%i -> %s", (n, words) => expect(inWords(n)).toBe(words));
});

describe("DSA films", () => {
  it("has a story for every scene", () => expect(Object.keys(dsaStories).sort()).toEqual(Object.keys(scenes).sort()));

  it.each(Object.keys(dsaStories))("%s: one text per picture, all of it speakable", (key) => {
    const { steps, said } = dsaFilm(key);
    expect(said).toHaveLength(steps.length);
    for (const { speech } of said.flat()) expect(speech).toMatch(/^[A-Za-z\s.,?!:'-]+$/);
    for (const { board } of steps) if (board) expect(board.scale).toBeGreaterThan(0.75);
  });
});

describe.each([...Object.entries(stories), ...Object.entries(dsaStories)])("cartoon %s", (_, story) => {
  it("leaves nothing the voice would read wrongly", () => {
    for (const { speech } of narrateStory(story).flat()) expect(speech).toMatch(/^[A-Za-z\s.,?!:'-]+$/);
  });

  it("uses pictures that exist, each id once per shot, and joins only boxes that are there", () => {
    const anyContext = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;
    const { draw } = createArt(anyContext);
    for (const { art, nodes = [], edges = [] } of story.shots) {
      for (const a of art) expect(() => draw(a.kind, 0, 0, 1, false, 1, { walking: false, pose: "", carry: a.carry, text: a.text })).not.toThrow();
      const ids = [...art, ...nodes].map((x) => x.id);
      expect(new Set(ids).size, ids.join()).toBe(ids.length);
      for (const e of edges) expect(nodes.map((n) => n.id)).toEqual(expect.arrayContaining([e.from, e.to]));
    }
  });
});
