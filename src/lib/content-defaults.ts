// The clinic's original website content. Used to fill the database (seed),
// to reset the public demo, and as a fallback if the database has no content yet.
// No "@/..." imports here: the seed script imports this file directly.
import type { PrismaClient } from "../generated/prisma/client";

export const serviceIcons = ["stethoscope", "sun", "smile", "gem", "sparkles", "siren", "shield", "heart", "scan"] as const;
export type ServiceIcon = (typeof serviceIcons)[number];

export type ServiceData = {
  id: string;
  icon: ServiceIcon;
  image: string;
  nameEn: string;
  nameEs: string;
  textEn: string;
  textEs: string;
  priceEn: string;
  priceEs: string;
  durationEn: string;
  durationEs: string;
};

export type PlanData = {
  featured: boolean;
  price: string;
  nameEn: string;
  nameEs: string;
  unitEn: string;
  unitEs: string;
  featuresEn: string[];
  featuresEs: string[];
  ctaEn: string;
  ctaEs: string;
  badgeEn: string;
  badgeEs: string;
};

export type DoctorData = { name: string; roleEn: string; roleEs: string; years: number };

export const defaultServices: ServiceData[] = [
  {
    id: "checkup",
    icon: "stethoscope",
    image: "photo-1606811971618-4486d14f3f99",
    nameEn: "Check-up & cleaning",
    nameEs: "Revisión y limpieza",
    textEn: "Exam, digital X-rays and professional cleaning in one visit.",
    textEs: "Examen, radiografías digitales y limpieza profesional en una visita.",
    priceEn: "$129",
    priceEs: "$129",
    durationEn: "60 min",
    durationEs: "60 min",
  },
  {
    id: "whitening",
    icon: "sun",
    image: "photo-1677026010083-78ec7f1b84ed",
    nameEn: "Teeth whitening",
    nameEs: "Blanqueamiento dental",
    textEn: "In-office whitening, up to 8 shades brighter in 90 minutes.",
    textEs: "Blanqueamiento en consulta, hasta 8 tonos más claro en 90 minutos.",
    priceEn: "$349",
    priceEs: "$349",
    durationEn: "90 min",
    durationEs: "90 min",
  },
  {
    id: "aligners",
    icon: "smile",
    image: "photo-1564420228450-d9a5bc8d6565",
    nameEn: "Clear aligners",
    nameEs: "Alineadores invisibles",
    textEn: "Nearly invisible aligners with a 3D preview of your new smile.",
    textEs: "Alineadores casi invisibles con vista previa 3D de tu nueva sonrisa.",
    priceEn: "from $2,900",
    priceEs: "desde $2,900",
    durationEn: "6–18 months",
    durationEs: "6–18 meses",
  },
  {
    id: "implants",
    icon: "gem",
    image: "photo-1771442873035-474765b40ac6",
    nameEn: "Dental implants",
    nameEs: "Implantes dentales",
    textEn: "Natural-looking, permanent replacement for missing teeth.",
    textEs: "Reemplazo permanente y natural para dientes perdidos.",
    priceEn: "from $2,400",
    priceEs: "desde $2,400",
    durationEn: "2–3 visits",
    durationEs: "2–3 visitas",
  },
  {
    id: "veneers",
    icon: "sparkles",
    image: "photo-1588776814546-1ffcf47267a5",
    nameEn: "Porcelain veneers",
    nameEs: "Carillas de porcelana",
    textEn: "Thin custom shells that fix chips, gaps and discoloration.",
    textEs: "Láminas finas a medida que corrigen fracturas, espacios y manchas.",
    priceEn: "from $950 / tooth",
    priceEs: "desde $950 / diente",
    durationEn: "2 visits",
    durationEs: "2 visitas",
  },
  {
    id: "emergency",
    icon: "siren",
    image: "photo-1629909613654-28e377c37b09",
    nameEn: "Emergency care",
    nameEs: "Urgencias",
    textEn: "Toothache or broken tooth? Same-day visits on weekdays.",
    textEs: "¿Dolor o diente roto? Citas el mismo día entre semana.",
    priceEn: "$95 exam",
    priceEs: "$95 examen",
    durationEn: "same day",
    durationEs: "mismo día",
  },
];

export const defaultPlans: PlanData[] = [
  {
    featured: false,
    price: "$129",
    nameEn: "New patient visit",
    nameEs: "Primera visita",
    unitEn: "one visit",
    unitEs: "una visita",
    featuresEn: ["Full exam & digital X-rays", "Professional cleaning", "Personal treatment plan"],
    featuresEs: ["Examen completo y radiografías", "Limpieza profesional", "Plan de tratamiento personal"],
    ctaEn: "Book this visit",
    ctaEs: "Reservar esta visita",
    badgeEn: "",
    badgeEs: "",
  },
  {
    featured: true,
    price: "$29",
    nameEn: "Smile Membership",
    nameEs: "Membresía Sonrisa",
    unitEn: "per month",
    unitEs: "al mes",
    featuresEn: ["2 check-ups & cleanings a year", "Free emergency exams", "15% off all treatments"],
    featuresEs: ["2 revisiones y limpiezas al año", "Urgencias sin costo de examen", "15% de descuento en tratamientos"],
    ctaEn: "Join the membership",
    ctaEs: "Unirme a la membresía",
    badgeEn: "No insurance? Start here",
    badgeEs: "¿Sin seguro? Empieza aquí",
  },
  {
    featured: false,
    price: "$349",
    nameEn: "Whitening",
    nameEs: "Blanqueamiento",
    unitEn: "one session",
    unitEs: "una sesión",
    featuresEn: ["In-office whitening, 90 min", "Take-home touch-up kit", "Shade check after 2 weeks"],
    featuresEs: ["Blanqueamiento en consulta, 90 min", "Kit de retoque para casa", "Control de tono a las 2 semanas"],
    ctaEn: "Book whitening",
    ctaEs: "Reservar blanqueamiento",
    badgeEn: "",
    badgeEs: "",
  },
];

export const defaultDoctors: DoctorData[] = [
  { name: "Dr. Elena Marsh", roleEn: "General & cosmetic dentistry", roleEs: "Odontología general y estética", years: 14 },
  { name: "Dr. Samuel Okafor", roleEn: "Implants & oral surgery", roleEs: "Implantes y cirugía oral", years: 11 },
  { name: "Dr. Priya Nandakumar", roleEn: "Orthodontics & aligners", roleEs: "Ortodoncia y alineadores", years: 9 },
];

// Writes the default content into the database (replaces what is there).

export async function writeDefaultContent(db: PrismaClient) {
  await db.$transaction([
    db.service.deleteMany(),
    db.pricingPlan.deleteMany(),
    db.doctor.deleteMany(),
    db.service.createMany({ data: defaultServices.map((s, i) => ({ ...s, position: i })) }),
    db.pricingPlan.createMany({ data: defaultPlans.map((p, i) => ({ ...p, position: i })) }),
    db.doctor.createMany({ data: defaultDoctors.map((d, i) => ({ ...d, position: i })) }),
  ]);
}
