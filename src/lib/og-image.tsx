import { ImageResponse } from "next/og";
import { SITE_NAME } from "./metadata";

export const ogSize = { width: 1200, height: 630 };

/** Share card in the site's dark theme, with the blue header glow. */
export function renderOgImage({
  eyebrow,
  title,
  details,
}: {
  eyebrow: string;
  title: string;
  details: string[];
}) {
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
          color: "#f2f2f0",
          backgroundColor: "#1b1b1b",
          backgroundImage:
            "linear-gradient(180deg, #1f4690 0%, #1b1b1b 78%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 30 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 60,
              height: 60,
              marginRight: 22,
              borderRadius: 16,
              backgroundColor: "#f2f2f0",
            }}
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#111111"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />
              <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />
              <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />
            </svg>
          </div>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 32, color: "#a9c9ff" }}>{eyebrow}</div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              columnGap: "0.25em",
              marginTop: 18,
              fontSize: title.length > 48 ? 64 : 80,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            {/* One box per word keeps "Data-Intensive" on one line. */}
            {title.split(" ").map((word, idx) => (
              <span key={idx} style={{ whiteSpace: "nowrap" }}>
                {word}
              </span>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#cbcbc8" }}>
          {details.join("  ·  ")}
        </div>
      </div>
    ),
    ogSize,
  );
}
