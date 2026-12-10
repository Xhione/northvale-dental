import { ImageResponse } from "next/og";

const SIZES = ["192", "512"] as const;
export const generateStaticParams = () => SIZES.map((size) => ({ size }));

// PNG app icons for the web app manifest, drawn from the same tooth mark as icon.svg.
export async function GET(_req: Request, { params }: RouteContext<"/app-icon/[size]">) {
  const { size } = await params;
  const px = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b5cc9" }}>
        <svg width={px * 0.6} height={px * 0.6} viewBox="14 13 36 36">
          <path d="M32 17c-4-3-9-3-12 0-4 3-4 9-2 15 2 5 3 13 6 15 2 1 3-2 4-6 1-3 2-5 4-5s3 2 4 5c1 4 2 7 4 6 3-2 4-10 6-15 2-6 2-12-2-15-3-3-8-3-12 0z" fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: px, height: px }
  );
}
