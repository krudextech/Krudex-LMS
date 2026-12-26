import { describe, expect, it } from "vitest";
import { courseJsonLd, isoDuration } from "./course-json-ld";

const course = {
  slug: "sql",
  title: "SQL for Product Analysts",
  subtitle: "Answer your own questions.",
  summary: "Long text",
  level: "beginner" as const,
  outcomes: ["Write joins"],
  durationSec: 5400,
  rating_avg: 4.5,
  rating_count: 2,
  instructor: { full_name: "Priya Raman" },
  categories: { name: "Data" },
};

describe("isoDuration", () => {
  it.each([[5400, "PT1H30M"], [7200, "PT2H"], [600, "PT10M"], [20, "PT1M"]])("%i seconds is %s", (sec, iso) => expect(isoDuration(sec)).toBe(iso));
});

describe("courseJsonLd", () => {
  it("links to the public course page and carries the rating", () => {
    expect(courseJsonLd(course, "https://krudex.test")).toMatchObject({
      "@type": "Course",
      url: "https://krudex.test/courses/sql",
      aggregateRating: { ratingValue: 4.5, ratingCount: 2 },
      hasCourseInstance: { courseWorkload: "PT1H30M" },
    });
  });
  it("leaves the rating out until someone has reviewed the course", () => {
    expect(courseJsonLd({ ...course, rating_avg: null, rating_count: 0 }, "https://krudex.test")).not.toHaveProperty("aggregateRating");
  });
});
