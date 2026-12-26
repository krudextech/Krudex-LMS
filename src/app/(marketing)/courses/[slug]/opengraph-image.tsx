import { ImageResponse } from "next/og";
import { X_LEFT, X_RIGHT } from "@/components/shell/wordmark";
import { getCourseDetail } from "@/features/catalog/queries";
import { formatDuration, topicAndLevel } from "@/lib/format";

// Link preview for a course: its title and facts, in the style of the site-wide preview (src/app/opengraph-image.tsx).
export const alt = "Course on Krudex";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Literal colours: the image renderer cannot read CSS variables. BLUE is the logo blue (--brand-blue).
const BLUE = "#2b7cb4";
const WHITE = "#fafafa";
const MUTED = "#a3a3a3";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  const shown = course?.status === "published" ? course : null;
  const title = shown?.title ?? "Free courses with certificates you can verify";
  const facts = shown
    ? [topicAndLevel(shown.categories?.name ?? null, shown.level), `${shown.lessonCount} ${shown.lessonCount === 1 ? "lesson" : "lessons"}`, formatDuration(shown.durationSec)]
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(circle at 100% 0%, #0c1d2b 0%, #000000 60%)",
          color: WHITE,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", fontSize: 56, fontWeight: 600, letterSpacing: -1 }}>
          Krude
          <svg width="40" height="40" viewBox="0 0 100 100" style={{ marginLeft: -12, marginBottom: 9 }}>
            <polygon points={X_RIGHT} fill={WHITE} />
            <polygon points={X_LEFT} fill={BLUE} />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "block", lineClamp: 3, fontSize: title.length > 60 ? 60 : 76, fontWeight: 600, lineHeight: 1.1, letterSpacing: -2 }}>{title}</div>
          {shown && <div style={{ display: "flex", fontSize: 32, color: MUTED }}>Taught by {shown.instructor.full_name}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 30 }}>
          <div style={{ width: 90, height: 3, background: BLUE }} />
          {facts.join("  ·  ")}
        </div>
      </div>
    ),
    size,
  );
}
