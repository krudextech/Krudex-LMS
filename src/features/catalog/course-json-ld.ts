import type { CourseDetail } from "./queries";

/** ISO 8601 duration: 5400 seconds is "PT1H30M". */
export function isoDuration(totalSec: number): string {
  const minutes = Math.max(1, Math.round(totalSec / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
}

type CourseFacts = Pick<
  CourseDetail,
  "slug" | "title" | "subtitle" | "summary" | "level" | "outcomes" | "durationSec" | "rating_avg" | "rating_count"
> & { instructor: { full_name: string }; categories: { name: string } | null };

/** https://schema.org/Course, with only facts the page itself shows. */
export function courseJsonLd(course: CourseFacts, siteUrl: string): Record<string, unknown> {
  const url = `${siteUrl}/courses/${course.slug}`;
  const krudex = { "@type": "Organization", name: "Krudex", url: siteUrl };
  return {
    "@type": "Course",
    "@id": url,
    url,
    name: course.title,
    description: course.subtitle || course.summary.slice(0, 300),
    provider: krudex,
    inLanguage: "en",
    educationalLevel: course.level,
    isAccessibleForFree: true,
    ...(course.categories && { about: course.categories.name }),
    ...(course.outcomes.length > 0 && { teaches: course.outcomes }),
    offers: { "@type": "Offer", category: "Free", price: 0, priceCurrency: "INR" },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Online",
      instructor: { "@type": "Person", name: course.instructor.full_name },
      ...(course.durationSec > 0 && { courseWorkload: isoDuration(course.durationSec) }),
    },
    ...(course.rating_count > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: course.rating_avg, ratingCount: course.rating_count, bestRating: 5, worstRating: 1 },
    }),
  };
}
