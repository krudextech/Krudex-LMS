import { ImageResponse } from "next/og";
import { X_LEFT, X_RIGHT } from "@/components/shell/wordmark";

// Link-preview image for the whole site: the Krudex mark and tagline on black, like the brand reveal.
export const alt = "Krudex — free courses with certificates you can verify";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Literal colours: the image renderer cannot read CSS variables. BLUE is the logo blue (--brand-blue).
const BLUE = "#2b7cb4";
const WHITE = "#fafafa";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
          background: "radial-gradient(circle at 50% 45%, #0c1d2b 0%, #000000 60%)",
          color: WHITE,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", fontSize: 150, fontWeight: 600, letterSpacing: -4 }}>
          Krude
          <svg width="108" height="108" viewBox="0 0 100 100" style={{ marginLeft: -35, marginBottom: 23 }}>
            <polygon points={X_RIGHT} fill={WHITE} />
            <polygon points={X_LEFT} fill={BLUE} />
          </svg>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 30, letterSpacing: 12, color: "#d4d4d4" }}>
          <div style={{ width: 90, height: 2, background: BLUE }} />
          BUILD <span style={{ color: BLUE }}>•</span> SOLVE <span style={{ color: BLUE }}>•</span> SCALE
          <div style={{ width: 90, height: 2, background: BLUE }} />
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#8f8f8f" }}>Free courses with certificates you can verify</div>
      </div>
    ),
    size,
  );
}
