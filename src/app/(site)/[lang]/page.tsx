import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight, BadgeCheck, CalendarClock, Check, Clock, HeartHandshake, MapPin, Phone, ScanLine,
  ShieldCheck, Sparkles, Star, Stethoscope, Sun, Smile, Gem, Siren, CalendarDays, Cpu, UsersRound, Heart,
} from "lucide-react";
import { getDictionary, isLocale } from "@/lib/i18n";
import { clinic, photos, unsplash } from "@/lib/clinic";
import { getSiteContent } from "@/lib/content";
import type { ServiceIcon } from "@/lib/content-defaults";
import { fill, cn } from "@/lib/format";
import { Header, Logo } from "@/components/site/header";
import { Reveal } from "@/components/site/reveal";
import { HeroStage } from "@/components/site/hero-stage";
import { BookingForm } from "@/components/site/booking-form";
import { ChatWidget, OpenChatButton } from "@/components/site/chat-widget";

const serviceIcons: Record<ServiceIcon, typeof Sparkles> = {
  stethoscope: Stethoscope, sun: Sun, smile: Smile, gem: Gem, sparkles: Sparkles, siren: Siren, shield: ShieldCheck, heart: Heart, scan: ScanLine,
};
const whyIcons = [ShieldCheck, HeartHandshake, ScanLine, CalendarClock];
// A ready-made 3D tooth is used if public/models/tooth.glb exists; otherwise the tooth built in code.
const findToothModel = () => (existsSync(path.join(process.cwd(), "public/models/tooth.glb")) ? "/models/tooth.glb" : undefined);

const featureIcons = [CalendarDays, ShieldCheck, Cpu, UsersRound];
// Unsplash photos: x-ray, implant, aligners (small hero cards) and whitening, implant, aligners (highlight cards)
const heroCardImages = ["photo-1588776814546-1ffcf47267a5", "photo-1771442873035-474765b40ac6", "photo-1564420228450-d9a5bc8d6565"];
const highlightImages = ["photo-1677026010083-78ec7f1b84ed", "photo-1771442873035-474765b40ac6", "photo-1564420228450-d9a5bc8d6565"];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [t, content] = await Promise.all([getDictionary(lang), getSiteContent(lang)]);
  const toothModelUrl = findToothModel();
  const serviceOptions = content.services.map((s) => ({ id: s.id, name: s.name }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: clinic.name,
    telephone: clinic.phone,
    email: clinic.email,
    address: { "@type": "PostalAddress", streetAddress: "1820 Maple Avenue, Suite 300", addressLocality: "Springfield", addressCountry: "US" },
    openingHours: ["Mo-Th 08:00-18:00", "Fr 08:00-15:00", "Sa 09:00-13:00"],
    aggregateRating: { "@type": "AggregateRating", ratingValue: clinic.rating.value, reviewCount: clinic.rating.count },
    priceRange: "$$",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header lang={lang} nav={t.nav} phone={clinic.phone} phoneHref={clinic.phoneHref} />

      <main>
        {/* HERO: text on the left, interactive 3D tooth on the right */}
        <HeroStage
          backgroundImage={unsplash(photos.treatmentRoom, 1800)}
          dragHint={t.hero.dragHint}
          modelUrl={toothModelUrl}
          cards={t.hero.cards.map((label, i) => ({ label, image: unsplash(heroCardImages[i], 360) }))}
        >
          {/* Not animated on purpose: the first screen must appear instantly (Largest Contentful Paint). */}
          <div>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold text-ink">
              <Sparkles className="size-4 text-brand-600" aria-hidden />
              {t.hero.badge}
            </span>
            <h1 className="mt-6 font-display text-[2.6rem] leading-[1.05] font-semibold tracking-tight text-ink sm:text-6xl lg:text-[4.1rem]">
              {t.hero.titleStart}{" "}
              <span className="bg-gradient-to-r from-brand-800 to-brand-500 bg-clip-text pr-1 text-transparent italic">{t.hero.titleAccent}</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">{t.hero.subtitle}</p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a href="#contact" className="group inline-flex items-center gap-2 rounded-full bg-brand-800 px-7 py-4 font-semibold text-white shadow-lift transition hover:bg-brand-700">
                {t.hero.primary}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
              </a>
              <OpenChatButton className="group inline-flex items-center gap-3 font-semibold text-ink">
                <span className="grid size-12 place-items-center rounded-full border-2 border-brand-800 text-brand-800 transition group-hover:bg-brand-800 group-hover:text-white">
                  <Sparkles className="size-5" aria-hidden />
                </span>
                {t.hero.secondary}
              </OpenChatButton>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm text-ink-soft">
              <span className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-current" aria-hidden />
                ))}
              </span>
              <span className="font-semibold text-ink">{clinic.rating.value}</span>
              {fill(t.hero.rating, { count: clinic.rating.count })}
            </div>
          </div>
        </HeroStage>

        {/* Feature strip + highlight cards */}
        <section className="relative bg-mist pb-20" aria-label={t.services.eyebrow}>
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <ul className="grid grid-cols-2 gap-y-6 border-y border-line py-7 lg:grid-cols-4 lg:divide-x lg:divide-line">
              {t.hero.features.map((f, i) => {
                const Icon = featureIcons[i];
                return (
                  <li key={f} className="flex items-center gap-3 lg:justify-center">
                    <Icon className="size-7 shrink-0 text-brand-800" strokeWidth={1.6} aria-hidden />
                    <span className="max-w-[8.5rem] text-[15px] leading-snug font-semibold text-ink">{f}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {t.hero.highlights.map((title, i) => (
                <Reveal key={title} delay={i * 0.08}>
                  <a
                    href="#services"
                    className="group relative flex aspect-[16/10] items-end overflow-hidden rounded-3xl bg-brand-50 p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift"
                  >
                    <Image
                      src={unsplash(highlightImages[i], 900)}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 32vw, 100vw"
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-brand-950/10 to-transparent" />
                    <h2 className="relative max-w-[60%] font-display text-2xl leading-tight font-semibold text-white">{title}</h2>
                    <span className="absolute right-5 bottom-5 grid size-11 place-items-center rounded-full bg-white text-ink shadow-soft transition group-hover:bg-brand-800 group-hover:text-white">
                      <ArrowRight className="size-4" aria-hidden />
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section id="services" className="scroll-mt-20 bg-white py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <SectionTitle eyebrow={t.services.eyebrow} title={t.services.title} />
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {content.services.map((s, i) => {
                const Icon = serviceIcons[s.icon] ?? Sparkles;
                return (
                  <Reveal key={s.id} delay={(i % 3) * 0.08}>
                    <article className="group h-full overflow-hidden rounded-3xl border border-line bg-mist/40 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <Image
                          src={unsplash(s.image, 800)}
                          alt={s.name}
                          fill
                          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                          className="object-cover transition duration-700 group-hover:scale-105"
                        />
                        <span className="absolute top-4 left-4 grid size-11 place-items-center rounded-xl bg-white/95 text-brand-700 shadow-soft">
                          <Icon className="size-5" aria-hidden />
                        </span>
                      </div>
                      <div className="p-6">
                        <h3 className="font-display text-xl font-semibold">{s.name}</h3>
                        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{s.text}</p>
                        <dl className="mt-5 flex gap-6 border-t border-line pt-4 text-sm">
                          <div>
                            <dt className="text-ink-soft">{t.services.from}</dt>
                            <dd className="font-semibold">{s.price}</dd>
                          </div>
                          <div>
                            <dt className="text-ink-soft">{t.services.duration}</dt>
                            <dd className="font-semibold">{s.duration}</dd>
                          </div>
                        </dl>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* WHY US */}
        <section className="py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2 lg:px-8">
            <Reveal className="relative">
              <div className="grid grid-cols-2 gap-4">
                <div className="relative mt-10 aspect-[3/4] overflow-hidden rounded-3xl shadow-soft">
                  <Image src={unsplash(photos.lounge, 700)} alt="Calm waiting lounge" fill sizes="(min-width: 1024px) 22vw, 50vw" className="object-cover" />
                </div>
                <div className="relative aspect-[3/4] overflow-hidden rounded-3xl shadow-soft">
                  <Image src={unsplash(photos.consult, 700)} alt="Dentist explaining a treatment plan" fill sizes="(min-width: 1024px) 22vw, 50vw" className="object-cover" />
                </div>
              </div>
            </Reveal>
            <div>
              <SectionTitle eyebrow={t.why.eyebrow} title={t.why.title} align="left" />
              <div className="mt-10 grid gap-6 sm:grid-cols-2">
                {t.why.items.map((item, i) => {
                  const Icon = whyIcons[i];
                  return (
                    <Reveal key={item.title} delay={i * 0.06}>
                      <span className="grid size-12 place-items-center rounded-2xl bg-brand-800 text-mist">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{item.text}</p>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="scroll-mt-20 bg-brand-900 py-24 text-mist">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <SectionTitle eyebrow={t.pricing.eyebrow} title={t.pricing.title} dark />
            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {content.plans.map((plan, i) => {
                const featured = plan.featured;
                return (
                  <Reveal key={plan.id} delay={i * 0.08}>
                    <div
                      className={cn(
                        "relative flex h-full flex-col rounded-3xl p-8",
                        featured ? "bg-mist text-ink shadow-lift lg:-translate-y-3" : "border border-white/15 bg-white/5"
                      )}
                    >
                      {plan.badge && (
                        <span className="absolute -top-3 left-8 rounded-full bg-coral px-3 py-1 text-xs font-semibold text-white">{plan.badge}</span>
                      )}
                      <h3 className="text-lg font-semibold">{plan.name}</h3>
                      <p className="mt-4 flex items-baseline gap-2">
                        <span className="font-display text-5xl font-semibold">{plan.price}</span>
                        <span className={featured ? "text-ink-soft" : "text-mist/70"}>/ {plan.unit}</span>
                      </p>
                      <ul className="mt-7 flex-1 space-y-3">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-3 text-[15px]">
                            <Check className={cn("mt-0.5 size-4 shrink-0", featured ? "text-brand-600" : "text-brand-100")} aria-hidden />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <a
                        href="#contact"
                        className={cn(
                          "mt-8 rounded-full py-3.5 text-center font-semibold transition",
                          featured ? "bg-brand-800 text-mist hover:bg-brand-700" : "bg-white/10 text-mist hover:bg-white/20"
                        )}
                      >
                        {plan.cta}
                      </a>
                    </div>
                  </Reveal>
                );
              })}
            </div>
            <p className="mx-auto mt-10 max-w-2xl text-center text-sm text-mist/70">{t.pricing.note}</p>
          </div>
        </section>

        {/* TEAM */}
        <section id="team" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <SectionTitle eyebrow={t.team.eyebrow} title={t.team.title} />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {content.doctors.map((d, i) => (
                <Reveal key={d.id} delay={(i % 3) * 0.08}>
                  <div className="flex h-full flex-col items-center rounded-3xl border border-line bg-white p-8 text-center">
                    <span
                      className="grid size-24 place-items-center rounded-full font-display text-3xl font-semibold text-brand-900"
                      style={{ background: ["#dbe8fd", "#e6f0ff", "#eef4ff"][i % 3] }}
                      aria-hidden
                    >
                      {d.initials}
                    </span>
                    <h3 className="mt-5 text-lg font-semibold">{d.name}</h3>
                    <p className="mt-1 text-[15px] text-brand-700">{d.role}</p>
                    <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-soft">
                      <BadgeCheck className="size-4 text-brand-600" aria-hidden />
                      {fill(t.team.years, { years: d.years })}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS + INSURANCE */}
        <section className="bg-haze/60 py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <SectionTitle eyebrow={t.testimonials.eyebrow} title={t.testimonials.title} />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {t.testimonials.items.map((r, i) => (
                <Reveal key={r.name} delay={i * 0.08}>
                  <figure className="flex h-full flex-col rounded-3xl bg-white p-8 shadow-soft">
                    <div className="flex gap-0.5 text-amber-500" aria-label="5 stars">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star key={j} className="size-4 fill-current" aria-hidden />
                      ))}
                    </div>
                    <blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-ink">“{r.text}”</blockquote>
                    <figcaption className="mt-6 font-semibold">{r.name}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
            <div className="mt-16 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink-soft">{t.insurance.title}</p>
              <ul className="mt-6 flex flex-wrap justify-center gap-3">
                {clinic.insurance.map((name) => (
                  <li key={name} className="rounded-full border border-ink/10 bg-white/70 px-5 py-2.5 text-[15px] font-semibold text-ink-soft">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-3xl px-5 lg:px-8">
            <SectionTitle eyebrow={t.faq.eyebrow} title={t.faq.title} />
            <div className="mt-12 divide-y divide-line rounded-3xl border border-line bg-white">
              {t.faq.items.map((item) => (
                <details key={item.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-[17px] font-semibold">
                    {item.q}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{item.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-8 flex flex-col items-center gap-4 rounded-3xl bg-brand-50 p-6 text-center sm:flex-row sm:text-left">
              <Sparkles className="size-8 shrink-0 text-brand-600" aria-hidden />
              <p className="flex-1 text-[15px] text-ink">{t.faq.askAi}</p>
              <OpenChatButton className="shrink-0 rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-mist hover:bg-brand-700">
                {t.chat.open}
              </OpenChatButton>
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="scroll-mt-20 bg-white py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
            <div>
              <SectionTitle eyebrow={t.contact.eyebrow} title={t.contact.title} align="left" />
              <p className="mt-4 text-lg text-ink-soft">{t.contact.subtitle}</p>
              <div className="mt-10 space-y-6">
                <InfoRow icon={Phone} title={t.contact.phone}>
                  <a href={clinic.phoneHref} className="block font-medium text-brand-700 hover:underline">{clinic.phone}</a>
                  <a href={`mailto:${clinic.email}`} className="block text-brand-700 hover:underline">{clinic.email}</a>
                </InfoRow>
                <InfoRow icon={MapPin} title={t.contact.visit}>{clinic.address}</InfoRow>
                <InfoRow icon={Clock} title={t.contact.hours}>
                  <ul className="space-y-0.5">
                    {clinic.hours.map((h) => (
                      <li key={h.days} className="flex justify-between gap-6 sm:w-64">
                        <span>{h.days}</span>
                        <span className="font-medium text-ink">{h.time}</span>
                      </li>
                    ))}
                  </ul>
                </InfoRow>
              </div>
              <div className="relative mt-10 hidden aspect-[16/9] overflow-hidden rounded-3xl lg:block">
                <Image src={unsplash(photos.office, 900)} alt="Northvale reception area" fill sizes="35vw" className="object-cover" />
              </div>
            </div>
            <div className="lg:sticky lg:top-24 lg:self-start">
              <BookingForm lang={lang} t={t.contact} services={serviceOptions} phone={clinic.phone} />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-brand-950 py-14 text-mist/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 md:flex-row md:items-start md:justify-between lg:px-8">
          <div className="max-w-sm">
            <Logo light />
            <p className="mt-4 text-sm leading-relaxed">{t.footer.demo}</p>
          </div>
          <div className="text-sm">
            <p>{clinic.address}</p>
            <p className="mt-1">{clinic.phone} · {clinic.email}</p>
            <div className="mt-4 flex gap-4">
              <Link href="/en" className="hover:text-mist">English</Link>
              <Link href="/es" className="hover:text-mist">Español</Link>
              <Link href="/admin/login" className="font-semibold text-brand-100 hover:text-mist">{t.footer.admin} →</Link>
            </div>
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-7xl px-5 text-xs text-mist/50 lg:px-8">
          © 2026 {clinic.name} (fictional). {t.footer.rights} Photos: Unsplash.
        </p>
      </footer>

      <ChatWidget lang={lang} t={t.chat} phone={clinic.phone} />
    </>
  );
}

function SectionTitle({ eyebrow, title, align = "center", dark = false }: { eyebrow: string; title: string; align?: "center" | "left"; dark?: boolean }) {
  return (
    <Reveal className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <p className={cn("text-sm font-semibold uppercase tracking-[0.18em]", dark ? "text-brand-100" : "text-brand-600")}>{eyebrow}</p>
      <h2 className={cn("mt-3 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl", dark ? "text-mist" : "text-ink")}>{title}</h2>
    </Reveal>
  );
}

function InfoRow({ icon: Icon, title, children }: { icon: typeof Phone; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="text-[15px] text-ink-soft">
        <p className="font-semibold text-ink">{title}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}
