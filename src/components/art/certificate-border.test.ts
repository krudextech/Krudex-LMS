import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CertificateBorder } from "./certificate-border";

describe("CertificateBorder", () => {
  it("opts every drawn shape in to the draw-in with pathLength", () => {
    const html = renderToStaticMarkup(createElement(CertificateBorder, { seed: 7 }));
    const shapes = html.match(/<(path|rect|circle)\b[^>]*>/g) ?? [];
    expect(shapes.length).toBeGreaterThan(10);
    for (const tag of shapes) expect(tag).toContain('pathLength="1"');
  });
});
