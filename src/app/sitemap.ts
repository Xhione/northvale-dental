import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return ["en", "es"].map((lang) => ({
    url: `${site}/${lang}`,
    changeFrequency: "monthly",
    priority: lang === "en" ? 1 : 0.8,
    alternates: { languages: { en: `${site}/en`, es: `${site}/es` } },
  }));
}
