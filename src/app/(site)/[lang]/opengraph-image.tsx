import { ImageResponse } from "next/og";

export const alt = "Northvale Dental Studio — modern dentistry in Springfield";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "linear-gradient(135deg, #f5f8fd 0%, #dbe8fd 100%)", color: "#0b1f3f", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="16" fill="#0b5cc9" />
            <path d="M32 17c-4-3-9-3-12 0-4 3-4 9-2 15 2 5 3 13 6 15 2 1 3-2 4-6 1-3 2-5 4-5s3 2 4 5c1 4 2 7 4 6 3-2 4-10 6-15 2-6 2-12-2-15-3-3-8-3-12 0z" fill="#ffffff" />
          </svg>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Northvale Dental Studio</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 82, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>Gentle, modern</div>
          <div style={{ fontSize: 82, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, color: "#0b5cc9" }}>dental care.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#4a5b78" }}>
          <span>Book online in 60 seconds</span>
          <span style={{ color: "#e4785b" }}>·</span>
          <span>AI assistant 24/7</span>
          <span style={{ color: "#e4785b" }}>·</span>
          <span>English & Español</span>
        </div>
      </div>
    ),
    size,
  );
}
