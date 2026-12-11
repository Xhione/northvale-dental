import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { getDictionary, isLocale, locales } from "@/lib/i18n";
import { Tracker } from "@/components/site/tracker";
import "../../globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl),
    title: t.meta.title,
    description: t.meta.description,
    alternates: { canonical: `/${lang}`, languages: { en: "/en", es: "/es" } },
    openGraph: { title: t.meta.title, description: t.meta.description, type: "website", locale: lang === "es" ? "es_US" : "en_US" },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${manrope.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh">
        {children}
        <Tracker locale={lang} />
      </body>
    </html>
  );
}
