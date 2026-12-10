"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { cn } from "@/lib/format";

type Props = {
  lang: "en" | "es";
  phone: string;
  phoneHref: string;
  nav: { services: string; pricing: string; team: string; faq: string; contact: string; book: string };
};

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-9" aria-hidden>
        <rect width="64" height="64" rx="16" fill={light ? "#ffffff" : "#0b5cc9"} />
        <path
          d="M32 17c-4-3-9-3-12 0-4 3-4 9-2 15 2 5 3 13 6 15 2 1 3-2 4-6 1-3 2-5 4-5s3 2 4 5c1 4 2 7 4 6 3-2 4-10 6-15 2-6 2-12-2-15-3-3-8-3-12 0z"
          fill={light ? "#0b5cc9" : "#ffffff"}
        />
      </svg>
      <span className={cn("leading-none", light ? "text-mist" : "text-ink")}>
        <span className="block font-display text-xl font-semibold tracking-tight">Northvale</span>
        <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] opacity-70">Dental Studio</span>
      </span>
    </span>
  );
}

export function Header({ lang, nav, phone, phoneHref }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#services", label: nav.services },
    { href: "#pricing", label: nav.pricing },
    { href: "#team", label: nav.team },
    { href: "#faq", label: nav.faq },
    { href: "#contact", label: nav.contact },
  ];
  const other = lang === "en" ? "es" : "en";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        scrolled || open ? "bg-mist/90 shadow-soft backdrop-blur-md" : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 lg:px-8">
        <Link href={`/${lang}`} aria-label="Northvale Dental Studio home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 text-[15px] font-medium text-ink-soft lg:flex" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-brand-700">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href={`/${other}`}
            className="rounded-full px-3 py-2 text-sm font-semibold uppercase text-ink-soft transition-colors hover:text-brand-700"
            aria-label={other === "es" ? "Ver en español" : "View in English"}
          >
            {other}
          </Link>
          <a href={phoneHref} className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Phone className="size-4 text-brand-600" aria-hidden />
            {phone}
          </a>
          <a
            href="#contact"
            className="rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-mist shadow-soft transition hover:bg-brand-700"
          >
            {nav.book}
          </a>
        </div>

        <button
          type="button"
          className="rounded-full p-2 text-ink lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Menu"
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-mist px-5 pb-6 pt-2 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-3.5 text-lg font-medium">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="mt-5 flex items-center gap-3">
            <a href="#contact" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-brand-800 py-3 text-center font-semibold text-mist">
              {nav.book}
            </a>
            <a href={phoneHref} className="rounded-full border border-line p-3" aria-label={phone}>
              <Phone className="size-5 text-brand-700" />
            </a>
            <Link href={`/${other}`} className="rounded-full border border-line px-4 py-3 text-sm font-semibold uppercase">
              {other}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
