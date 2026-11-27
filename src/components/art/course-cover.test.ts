import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CourseCover, wrapTitle } from "./course-cover";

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
});
