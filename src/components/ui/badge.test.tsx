import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";

describe("Badge", () => {
  it("renders a decorative dot before the label when dot is set", () => {
    const html = renderToStaticMarkup(<Badge dot>Draft</Badge>);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(1);
    expect(html.indexOf("aria-hidden")).toBeLessThan(html.indexOf("Draft"));
  });

  it("renders no dot by default", () => {
    expect(renderToStaticMarkup(<Badge>Draft</Badge>)).not.toContain("aria-hidden");
  });
});
