import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import { defaultDoctors, defaultPlans, defaultServices, type ServiceIcon } from "@/lib/content-defaults";

// Services, prices and doctors come from the database, so the clinic edits them in the admin panel.
// The site reads them through a cache; the admin actions clear it with updateTag(CONTENT_TAG).
export const CONTENT_TAG = "site-content";

export type SiteService = { id: string; icon: ServiceIcon; image: string; name: string; text: string; price: string; duration: string };
export type SitePlan = { id: string; featured: boolean; price: string; name: string; unit: string; features: string[]; cta: string; badge: string };
export type SiteDoctor = { id: string; name: string; role: string; years: number; initials: string };
export type SiteContent = { services: SiteService[]; plans: SitePlan[]; doctors: SiteDoctor[] };

export const initials = (name: string) =>
  name
    .replace(/^(dr|dra)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const pick = <T extends Record<string, unknown>>(row: T, field: string, locale: Locale) =>
  String(row[`${field}${locale === "es" ? "Es" : "En"}`] ?? "");

type Rows = {
  services: (typeof defaultServices)[number][];
  plans: ((typeof defaultPlans)[number] & { id: string })[];
  doctors: ((typeof defaultDoctors)[number] & { id: string })[];
};

export function localize(rows: Rows, locale: Locale): SiteContent {
  const es = locale === "es";
  return {
    services: rows.services.map((s) => ({
      id: s.id,
      icon: s.icon,
      image: s.image,
      name: pick(s, "name", locale),
      text: pick(s, "text", locale),
      price: pick(s, "price", locale),
      duration: pick(s, "duration", locale),
    })),
    plans: rows.plans.map((p) => ({
      id: p.id,
      featured: p.featured,
      price: p.price,
      name: pick(p, "name", locale),
      unit: pick(p, "unit", locale),
      features: es ? p.featuresEs : p.featuresEn,
      cta: pick(p, "cta", locale),
      badge: pick(p, "badge", locale),
    })),
    doctors: rows.doctors.map((d) => ({ id: d.id, name: d.name, role: pick(d, "role", locale), years: d.years, initials: initials(d.name) })),
  };
}

// Active content only, in the admin's order. Falls back to the built-in content if the database is still empty.
async function loadRows(): Promise<Rows> {
  const [services, plans, doctors] = await Promise.all([
    db.service.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
    db.pricingPlan.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
    db.doctor.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
  ]);
  const empty = !services.length && !plans.length && !doctors.length;
  if (empty && !(await db.service.count())) {
    return {
      services: defaultServices,
      plans: defaultPlans.map((p, i) => ({ ...p, id: `default-${i}` })),
      doctors: defaultDoctors.map((d, i) => ({ ...d, id: `default-${i}` })),
    };
  }
  return { services: services as Rows["services"], plans, doctors };
}

export async function getSiteContent(locale: Locale): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("max");
  return localize(await loadRows(), locale);
}
