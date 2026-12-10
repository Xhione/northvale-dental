// Answers used when the AI is not configured or unavailable, so visitors always get help.
// Pure functions: easy to unit-test.

import { clinic } from "@/lib/clinic";

export type AssistantAnswer = {
  reply: string;
  intent: "question" | "booking" | "emergency" | "human" | "other";
  used_sources: number[];
  lead: { name: string; phone: string; email: string; service: string; preferred_time: string; complete: boolean };
};

type PassageLike = { heading: string; content: string };
type ServiceLike = { id: string; name: string; text: string; price: string; duration: string };

const PRICE_WORDS = ["price", "cost", "how much", "fee", "precio", "cuánto", "cuanto", "cuesta", "vale"];

// A service the question names, by code ("whitening") or by a long word of its name ("implants").
export function findService(question: string, services: ServiceLike[]): ServiceLike | undefined {
  const t = question.toLowerCase();
  return services.find(
    (s) => t.includes(s.id.replace(/-/g, " ")) || s.name.toLowerCase().split(/[^\p{L}]+/u).some((w) => w.length >= 5 && t.includes(w))
  );
}

export const EMERGENCY_WORDS = [
  "pain", "hurts", "hurt", "toothache", "swelling", "swollen", "bleeding", "broken", "broke", "chipped", "knocked", "emergency", "urgent",
  "dolor", "duele", "hinchazón", "hinchado", "sangra", "roto", "urgencia", "urgente",
];
const BOOKING_WORDS = ["book", "appointment", "schedule", "visit", "reserve", "cita", "reservar", "agendar"];

const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;

export function detectIntent(text: string): AssistantAnswer["intent"] {
  const t = text.toLowerCase();
  if (EMERGENCY_WORDS.some((w) => t.includes(w))) return "emergency";
  if (BOOKING_WORDS.some((w) => t.includes(w))) return "booking";
  return "question";
}

export function fallbackAnswer(question: string, passages: PassageLike[], locale: string, services: ServiceLike[] = []): AssistantAnswer {
  const es = locale === "es";
  const intent = detectIntent(question);
  const phone = question.match(PHONE_RE)?.[1]?.trim() ?? "";
  const email = question.match(EMAIL_RE)?.[0] ?? "";
  const lead = { name: "", phone, email, service: "", preferred_time: "", complete: false };

  if (intent === "emergency") {
    return {
      intent,
      used_sources: [],
      lead,
      reply: es
        ? `Lamento que tengas molestias. Ofrecemos urgencias el mismo día entre semana: llámanos al ${clinic.phone} (mejor antes de las 11:00).`
        : `I'm sorry you're in pain. We offer same-day emergency visits on weekdays. Please call us at ${clinic.phone}, ideally before 11:00.`,
    };
  }
  if (intent === "booking") {
    return {
      intent,
      used_sources: [],
      lead,
      reply: es
        ? `¡Con gusto! Usa el formulario "Solicita una cita" en esta página o llámanos al ${clinic.phone} y confirmamos tu hora.`
        : `Happy to help! Use the "Request an appointment" form on this page or call ${clinic.phone}, and we'll confirm a time with you.`,
    };
  }
  // Prices come from the live price list (edited in the admin panel), never from older documents.
  const service = PRICE_WORDS.some((w) => question.toLowerCase().includes(w)) ? findService(question, services) : undefined;
  if (service) {
    return {
      intent: "question",
      used_sources: [],
      lead: { ...lead, service: service.id },
      reply: es
        ? `${service.name}: ${service.price} (${service.duration}). ${service.text}

¿Quieres una cita? Usa el formulario o llámanos al ${clinic.phone}.`
        : `${service.name}: ${service.price} (${service.duration}). ${service.text}

Want to book? Use the form on this page or call ${clinic.phone}.`,
    };
  }
  if (passages.length) {
    const top = passages[0];
    const snippet = top.content.length > 420 ? top.content.slice(0, 420).replace(/\s+\S*$/, "") + "…" : top.content;
    return {
      intent: "question",
      used_sources: [1],
      lead,
      reply: es
        ? `Esto es lo que encontré en la información de la clínica:\n${snippet}\n\nPara más detalles llámanos al ${clinic.phone}.`
        : `Here's what I found in our clinic information:\n${snippet}\n\nFor anything else, call us at ${clinic.phone}.`,
    };
  }
  return {
    intent: "other",
    used_sources: [],
    lead,
    reply: es
      ? `No estoy seguro de eso. Llámanos al ${clinic.phone} o deja tu nombre y teléfono y te llamaremos.`
      : `I'm not sure about that one. Call us at ${clinic.phone}, or leave your name and phone number and we'll call you back.`,
  };
}
