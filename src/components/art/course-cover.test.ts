import { createElement } from "react";
import { X_MAX_X, X_MIN_X } from "@/components/shell/wordmark";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/contrast";
import { CATEGORY_PALETTE, COVER_PALETTE, CourseCover, coverPaletteIndex, wrapTitle } from "./course-cover";
import { hashString } from "./random";

describe("wrapTitle", () => {
  it("keeps a short title on one line", () => {
    expect(wrapTitle("Intro to SQL", 24, 3)).toEqual(["Intro to SQL"]);
  });

  it("returns no lines for an empty or blank title", () => {
    expect(wrapTitle("", 24, 3)).toEqual([]);
    expect(wrapTitle("   \n ", 24, 3)).toEqual([]);
  });

  it("wraps at word boundaries and collapses extra whitespace", () => {
    expect(wrapTitle("hello   world foo", 10, 3)).toEqual(["hello", "world foo"]);
  });

  it("fills a line up to exactly maxChars", () => {
    expect(wrapTitle("abc def", 7, 2)).toEqual(["abc def"]);
    expect(wrapTitle("abc defg", 7, 2)).toEqual(["abc", "defg"]);
  });

  it("splits a word longer than maxChars across lines", () => {
    expect(wrapTitle("abcdefghijkl", 5, 5)).toEqual(["abcde", "fghij", "kl"]);
  });

  it("truncates with an ellipsis at maxLines", () => {
    expect(wrapTitle("one two three four five six", 7, 2)).toEqual(["one two", "three…"]);
  });

  it("does not add an ellipsis when everything fits in maxLines", () => {
    const lines = wrapTitle("one two three", 7, 2);
    expect(lines).toEqual(["one two", "three"]);
    expect(lines.join("")).not.toContain("…");
  });

  it("keeps the ellipsis line within maxChars even when the last line is already full", () => {
    const lines = wrapTitle("one two three", 7, 1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe("one tw…");
    expect(lines[0].length).toBeLessThanOrEqual(7);
  });

  it("never exceeds maxChars or maxLines, for assorted titles", () => {
    const titles = [
      "A very long course title that keeps going and going well past three lines of text",
      "Supercalifragilisticexpialidocious Pneumonoultramicroscopic Silicovolcanoconiosis",
      "x ".repeat(100),
      "Sentence with exactly twenty-four!! chars here and more after it",
      "日本語のとても長いタイトルがここに入ります日本語のとても長いタイトルがここに入ります",
    ];
    for (const maxChars of [5, 7, 12, 24]) {
      for (const maxLines of [1, 2, 3]) {
        for (const t of titles) {
          const lines = wrapTitle(t, maxChars, maxLines);
          expect(lines.length).toBeLessThanOrEqual(maxLines);
          for (const line of lines) expect([...line].length).toBeLessThanOrEqual(maxChars);
        }
      }
    }
  });
});

describe("CourseCover", () => {
  const render = (props: { seed: number; title: string; variant?: "card" | "share"; categoryName?: string }) =>
    renderToStaticMarkup(createElement(CourseCover, props));

  it("renders identical markup for the same seed and title", () => {
    expect(render({ seed: 123, title: "SQL for Product Analysts" })).toBe(render({ seed: 123, title: "SQL for Product Analysts" }));
  });

  it("renders different art for different seeds", () => {
    const markups = new Set([1, 2, 3, 4, 5, 6].map((seed) => render({ seed, title: "Same title" })));
    expect(markups.size).toBe(6);
  });

  it("shows the title and the upper-cased category", () => {
    const html = render({ seed: 9, title: "Intro to SQL", categoryName: "Data" });
    expect(html).toContain("Intro to SQL");
    expect(html).toContain("DATA");
  });

  it("escapes markup in titles", () => {
    const html = render({ seed: 9, title: "<script>alert(1)</script>" });
    expect(html).not.toContain("<script>");
  });

  it("renders the share variant at 1200x630 and the card at 640x360", () => {
    expect(render({ seed: 1, title: "t", variant: "share" })).toContain('viewBox="0 0 1200 630"');
    expect(render({ seed: 1, title: "t" })).toContain('viewBox="0 0 640 360"');
  });

  it("does not throw for negative seeds and an empty title", () => {
    expect(() => render({ seed: -5, title: "" })).not.toThrow();
  });

  it("every palette background passes AA with white text", () => {
    for (const { bg } of COVER_PALETTE) expect(contrast(bg, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("courses in the same category share a hue", () => {
    expect(coverPaletteIndex("Data", 1)).toBe(coverPaletteIndex(" data ", 999));
  });

  it("the seeded categories get different hues", () => {
    const names = ["Data", "Design", "Web Development", "Product", "Writing", "Business", "Computer Science"];
    expect(new Set(names.map((n) => coverPaletteIndex(n, 1))).size).toBe(names.length);
  });

  it("the hue map ignores case and spaces", () => {
    expect(coverPaletteIndex(" Web Development ", 1)).toBe(CATEGORY_PALETTE["web development"]);
  });

  it("other categories fall back to the hash", () => {
    expect(coverPaletteIndex("Cooking", 3)).toBe(hashString("cooking") % COVER_PALETTE.length);
  });

  it("category names that match Object.prototype keys still get a valid hue", () => {
    for (const name of ["Constructor", "toString", "__proto__", "hasOwnProperty"]) {
      const index = coverPaletteIndex(name, 1);
      expect(Number.isInteger(index), name).toBe(true);
      expect(index, name).toBeGreaterThanOrEqual(0);
      expect(index, name).toBeLessThan(COVER_PALETTE.length);
      expect(() => render({ seed: 1, title: "t", categoryName: name }), name).not.toThrow();
    }
  });

  it("falls back to the seed without a category", () => {
    expect(coverPaletteIndex(undefined, 7)).toBe(7 % COVER_PALETTE.length);
    const index = coverPaletteIndex(undefined, -5);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(COVER_PALETTE.length);
  });

  it("long and non-Latin titles stay within three lines", () => {
    for (const title of ["word ".repeat(24).trim(), "日本語のとても長いタイトルがここに入ります".repeat(6)]) {
      expect(render({ seed: 3, title }).match(/<tspan/g)?.length ?? 0).toBeLessThanOrEqual(3);
    }
  });

  it("keeps the big chevron clear of the title block for every seed", () => {
    // The title is at x=32 and up to ~430 wide; the mark's leftmost point (X_MIN_X, the blue tail) must start right of it.
    for (let seed = 0; seed < 200; seed++) {
      const html = render({ seed, title: "Supercalifragilistic expialidocious course" });
      const m = html.match(/translate\((-?\d+) -?\d+\) scale\(([\d.]+)\)" stroke="none"/);
      expect(m, `seed ${seed}`).not.toBeNull();
      expect(Number(m![1]) + X_MIN_X * Number(m![2]), `seed ${seed}`).toBeGreaterThanOrEqual(450 - 1e-6);
    }
  });

  it("keeps the faded small chevron pair inside the art for every seed", () => {
    for (let seed = 0; seed < 200; seed++) {
      const html = render({ seed, title: "Intro to SQL" });
      const m = html.match(/translate\((-?\d+) -?\d+\) scale\(([\d.]+)\)" stroke="#[0-9a-f]{6}" stroke-opacity/);
      expect(m, `seed ${seed}`).not.toBeNull();
      expect(Number(m![1]) + X_MAX_X * Number(m![2]), `seed ${seed}`).toBeLessThanOrEqual(640 - 32);
    }
  });

  it("sets the category label at a size readable on a card", () => {
    const html = render({ seed: 9, title: "Intro to SQL", categoryName: "Data" });
    expect(html).toMatch(/font-size="18"[^>]*>DATA</);
  });

  it("passes preserveAspectRatio through to the svg only when given", () => {
    const withCrop = renderToStaticMarkup(createElement(CourseCover, { seed: 1, title: "t", preserveAspectRatio: "xMinYMid slice" }));
    expect(withCrop).toContain('preserveAspectRatio="xMinYMid slice"');
    expect(render({ seed: 1, title: "t" })).not.toContain("preserveAspectRatio");
  });

  it("draws a picture without lettering when artOnly is set", () => {
    const art = (categoryName?: string, seed = 9) => renderToStaticMarkup(createElement(CourseCover, { seed, title: "Intro to SQL", categoryName, artOnly: true }));
    const names = ["Data", "Design", "Web Development", "Product", "Writing", "Computer Science", "Cooking"];
    for (const name of names) expect(art(name), name).not.toContain("<text");
    // Each category has its own picture, not only its own colour.
    const shapes = names.map((n) => art(n).replace(/#[0-9a-f]{6}/g, ""));
    expect(new Set(shapes).size).toBe(names.length);
    expect(art("Data", 4)).toBe(art("Data", 4));
    expect(() => art("__proto__", -5)).not.toThrow();
  });

  it("does not render a glyph slot", () => {
    expect(render({ seed: 3, title: "Intro to SQL", categoryName: "Data" })).not.toContain("<circle");
  });
});
