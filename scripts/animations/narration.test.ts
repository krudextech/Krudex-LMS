import { describe, expect, it } from "vitest";
import { explanations, narrate, speakable } from "./narration";
import { scenes } from "./scenes";

describe("speakable", () => {
  it.each([
    ["O(n²) against O(n log n).", "O of n squared against O of n log n."],
    ["Choose “b”. Save {a, b}.", "Choose B. Save A, B."],
    ["At 9 the partner is -2.", "At 9 the partner is minus 2."],
    ["22° is warmer.", "22 degrees is warmer."],
    ["3 – 5 starts before 4.", "3 to 5 starts before 4."],
    ["2 × 2 = 4, 3 + 3 = 6", "2 times 2 equals 4, 3 plus 3 equals 6"],
  ])("%j -> %j", (text, speech) => expect(speakable(text)).toBe(speech));
});

describe("narrate", () => {
  it("covers every scene, and leaves no symbol the voice would read wrongly", () => {
    expect(Object.keys(explanations).sort()).toEqual(Object.keys(scenes).sort());
    for (const [key, scene] of Object.entries(scenes)) {
      const said = narrate(key, scene.build().map((s) => s.caption)).flat();
      for (const { speech } of said) expect(speech, key).toMatch(/^[\w\s.,?!:'-]+$/);
    }
  });

  it("fails when a scene and its explanations no longer line up", () => {
    expect(() => narrate("stack", ["one step"])).toThrow("stack has 1 steps but 13 explanations");
  });
});
