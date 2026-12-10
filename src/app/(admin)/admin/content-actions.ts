"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireViewer } from "@/lib/admin";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { CONTENT_TAG } from "@/lib/content";
import { serviceIcons, writeDefaultContent } from "@/lib/content-defaults";

export type SaveState = { ok?: string; error?: string; fieldErrors?: Record<string, string> };

// After any change: the website shows it right away, the admin page refreshes.
function published() {
  updateTag(CONTENT_TAG);
  revalidatePath("/admin/content");
}

async function editor() {
  const viewer = await requireViewer();
  if (!rateLimit(`content:${viewer.id}`, 60, 10 * 60_000).ok) throw new Error("Too many changes. Wait a few minutes.");
  return viewer;
}

const text = (max: number, label: string) => z.string().trim().min(1, `${label} is required`).max(max, `${label}: max ${max} characters`);
const optional = (max: number) => z.string().trim().max(max).default("");
const lines = (max: number) =>
  z
    .string()
    .default("")
    .transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8))
    .pipe(z.array(z.string().max(max)));
const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

// Accepts a photo id ("photo-…") or a full images.unsplash.com link.
const unsplashId = z
  .string()
  .trim()
  .transform((v) => v.match(/(photo-[a-zA-Z0-9-]+)/)?.[1] ?? "")
  .pipe(z.string().min(1, "Paste an images.unsplash.com link or a photo-… id"));

function fail(error: z.ZodError): SaveState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { error: "Please fix the highlighted fields.", fieldErrors };
}

async function run(fn: () => Promise<SaveState>): Promise<SaveState> {
  try {
    return await fn();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save." };
  }
}

// ---------- services ----------

const serviceSchema = z.object({
  originalId: z.string().max(40).default(""),
  id: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Code: 2–40 latin letters, digits or dashes"),
  icon: z.enum(serviceIcons),
  image: unsplashId,
  active: checkbox,
  nameEn: text(60, "Name (EN)"),
  nameEs: text(60, "Name (ES)"),
  textEn: text(200, "Description (EN)"),
  textEs: text(200, "Description (ES)"),
  priceEn: text(40, "Price (EN)"),
  priceEs: text(40, "Price (ES)"),
  durationEn: text(40, "Duration (EN)"),
  durationEs: text(40, "Duration (ES)"),
});

export async function saveService(_prev: SaveState, formData: FormData): Promise<SaveState> {
  return run(async () => {
    await editor();
    const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return fail(parsed.error);
    const { originalId, ...data } = parsed.data;

    if (originalId && originalId !== data.id && (await db.service.findUnique({ where: { id: data.id } }))) {
      return { error: "Another service already uses this code.", fieldErrors: { id: "Already used" } };
    }
    if (originalId) {
      await db.service.update({ where: { id: originalId }, data });
    } else {
      if (await db.service.findUnique({ where: { id: data.id } })) return { error: "Another service already uses this code.", fieldErrors: { id: "Already used" } };
      if ((await db.service.count()) >= 20) return { error: "Limit: 20 services." };
      const last = await db.service.aggregate({ _max: { position: true } });
      await db.service.create({ data: { ...data, position: (last._max.position ?? -1) + 1 } });
    }
    published();
    return { ok: `Saved “${data.nameEn}”. The website is updated.` };
  });
}

// ---------- pricing plans ----------

const planSchema = z.object({
  id: z.string().max(40).default(""),
  active: checkbox,
  featured: checkbox,
  price: text(20, "Price"),
  nameEn: text(50, "Name (EN)"),
  nameEs: text(50, "Name (ES)"),
  unitEn: text(30, "Unit (EN)"),
  unitEs: text(30, "Unit (ES)"),
  featuresEn: lines(80),
  featuresEs: lines(80),
  ctaEn: text(40, "Button (EN)"),
  ctaEs: text(40, "Button (ES)"),
  badgeEn: optional(40),
  badgeEs: optional(40),
});

export async function savePlan(_prev: SaveState, formData: FormData): Promise<SaveState> {
  return run(async () => {
    await editor();
    const parsed = planSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return fail(parsed.error);
    const { id, ...data } = parsed.data;
    if (id) {
      await db.pricingPlan.update({ where: { id }, data });
    } else {
      if ((await db.pricingPlan.count()) >= 6) return { error: "Limit: 6 plans." };
      const last = await db.pricingPlan.aggregate({ _max: { position: true } });
      await db.pricingPlan.create({ data: { ...data, position: (last._max.position ?? -1) + 1 } });
    }
    published();
    return { ok: `Saved “${data.nameEn}”. The website is updated.` };
  });
}

// ---------- doctors ----------

const doctorSchema = z.object({
  id: z.string().max(40).default(""),
  active: checkbox,
  name: text(60, "Name"),
  roleEn: text(60, "Specialty (EN)"),
  roleEs: text(60, "Specialty (ES)"),
  years: z.coerce.number({ message: "Years must be a number" }).int().min(0).max(60),
});

export async function saveDoctor(_prev: SaveState, formData: FormData): Promise<SaveState> {
  return run(async () => {
    await editor();
    const parsed = doctorSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return fail(parsed.error);
    const { id, ...data } = parsed.data;
    if (id) {
      await db.doctor.update({ where: { id }, data });
    } else {
      if ((await db.doctor.count()) >= 12) return { error: "Limit: 12 doctors." };
      const last = await db.doctor.aggregate({ _max: { position: true } });
      await db.doctor.create({ data: { ...data, position: (last._max.position ?? -1) + 1 } });
    }
    published();
    return { ok: `Saved ${data.name}. The website is updated.` };
  });
}

// ---------- shared: delete, reorder, reset ----------

const kinds = { service: "service", plan: "pricingPlan", doctor: "doctor" } as const;
const itemSchema = z.object({ kind: z.enum(["service", "plan", "doctor"]), id: z.string().min(1).max(40) });

type Ordered = { id: string; position: number };
type Table = {
  findMany: (a: object) => Promise<Ordered[]>;
  update: (a: object) => Promise<unknown>;
  delete: (a: object) => Promise<unknown>;
};
const table = (kind: keyof typeof kinds) => db[kinds[kind]] as unknown as Table;

export async function deleteContentItem(formData: FormData) {
  await editor();
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await table(parsed.data.kind).delete({ where: { id: parsed.data.id } }).catch(() => null);
  published();
}

export async function moveContentItem(formData: FormData) {
  await editor();
  const parsed = itemSchema.extend({ dir: z.enum(["up", "down"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const t = table(parsed.data.kind);
  const rows = await t.findMany({ select: { id: true, position: true }, orderBy: [{ position: "asc" }, { id: "asc" }] });
  const i = rows.findIndex((r) => r.id === parsed.data.id);
  const j = parsed.data.dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  // Rewrite positions 0..n so the order is always clean.
  await db.$transaction(rows.map((r, position) => t.update({ where: { id: r.id }, data: { position } })) as never);
  published();
}

export async function resetContent() {
  await editor();
  await writeDefaultContent(db);
  published();
}
