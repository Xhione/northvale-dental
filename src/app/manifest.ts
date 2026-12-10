import type { MetadataRoute } from "next";

// Makes the site installable as an app ("Add to Home Screen" on phones, "Install" in desktop Chrome/Edge).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Northvale Dental Studio",
    short_name: "Northvale",
    description: "Book a visit, ask our AI assistant and see prices.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#f5f8ff",
    theme_color: "#0b5cc9",
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
