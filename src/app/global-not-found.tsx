import type { Metadata } from "next";
import Link from "next/link";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { clinic } from "@/lib/clinic";
import "./globals.css";

// Shown for any address that matches no page (the site and the admin have separate layouts, so the 404 lives here).
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: `Page not found | ${clinic.name}`,
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${manrope.variable} ${jakarta.variable}`}>
      <body className="grid min-h-dvh place-items-center bg-mist px-6">
        <main className="max-w-lg text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="mx-auto size-14" />
          <p className="mt-8 text-sm font-semibold tracking-widest text-brand-800">404</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">This page doesn&rsquo;t exist.</h1>
          <p className="mt-4 text-ink-soft">The link may be old or mistyped. Everything else is one click away.</p>
          <p className="mt-1 text-ink-soft" lang="es">Esta página no existe.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/en" className="rounded-full bg-brand-800 px-6 py-3 font-medium text-white hover:bg-brand-700">
              Back to the homepage
            </Link>
            <Link href="/es" className="rounded-full bg-white px-6 py-3 font-medium text-ink ring-1 ring-line hover:ring-brand-500">
              Ir al inicio
            </Link>
            <a href={clinic.phoneHref} className="rounded-full px-6 py-3 font-medium text-ink-soft hover:text-ink">
              Call {clinic.phone}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
