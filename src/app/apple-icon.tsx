import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Home-screen icon for iPhone / iPad ("Add to Home Screen").
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b5cc9" }}>
        <svg width={112} height={112} viewBox="14 13 36 36">
          <path d="M32 17c-4-3-9-3-12 0-4 3-4 9-2 15 2 5 3 13 6 15 2 1 3-2 4-6 1-3 2-5 4-5s3 2 4 5c1 4 2 7 4 6 3-2 4-10 6-15 2-6 2-12-2-15-3-3-8-3-12 0z" fill="#ffffff" />
        </svg>
      </div>
    ),
    size
  );
}
