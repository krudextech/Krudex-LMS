import { describe, expect, it } from "vitest";
import { toSearchQuery } from "./search-query";

describe("toSearchQuery", () => {
  it("matches every word from its start", () => {
    expect(toSearchQuery("typesc")).toEqual({ query: "typesc:*" });
    expect(toSearchQuery("product  analy")).toEqual({ query: "product:* & analy:*" });
  });

  it("never passes query operators through", () => {
    expect(toSearchQuery("a & b | !c:* (d) 'e' <-> \\")).toEqual({ query: "a:* & b:* & c:* & d:* & e:*" });
    expect(toSearchQuery("A/B tests")).toEqual({ query: "A:* & B:* & tests:*" });
  });

  it("keeps quotes, exclusions and or", () => {
    for (const q of ['"system design"', "sql -beginner", "sql or design"]) expect(toSearchQuery(q)).toEqual({ query: q, type: "websearch" });
  });

  it("handles input without any words", () => {
    expect(toSearchQuery("+++")).toEqual({ query: "+++", type: "websearch" });
  });
});
