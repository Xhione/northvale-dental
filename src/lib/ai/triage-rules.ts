// Rule-based sorting of requests, used when the AI is unavailable. Pure, unit-tested.
import { clinic } from "@/lib/clinic";
import { EMERGENCY_WORDS } from "./fallback";

export type TriageInput = {
  name: string;
  message: string;
  service?: string | null;
  preferredTime?: string | null;
  locale?: string;
};

export type Triage = {
  priority: "URGENT" | "NORMAL" | "LOW" | "SPAM";
  summary: string;
  suggested_reply: string;
};

const SPAM_WORDS = ["seo", "backlink", "crypto", "casino", "marketing agency", "rank #1", "guest post", "web design services", "http://", "https://", "www."];
const SOON_WORDS = ["today", "asap", "tonight", "right now", "hoy", "ahora"];

export function triageByRules(input: TriageInput): Triage {
  const text = `${input.name} ${input.message} ${input.preferredTime ?? ""}`.toLowerCase();
  const es = input.locale === "es";
  const first = input.name.split(" ")[0] || (es ? "hola" : "there");

  if (SPAM_WORDS.some((w) => text.includes(w))) {
    return { priority: "SPAM", summary: "Looks like spam or advertising (rule-based check).", suggested_reply: "" };
  }
  if (EMERGENCY_WORDS.some((w) => text.includes(w)) || SOON_WORDS.some((w) => text.includes(w))) {
    return {
      priority: "URGENT",
      summary: `Possible dental emergency${input.service ? ` (${input.service})` : ""}: call back first.`,
      suggested_reply: es
        ? `Hola ${first}, recibimos tu mensaje. Te llamaremos lo antes posible; si el dolor es fuerte, llámanos al ${clinic.phone}.`
        : `Hi ${first}, we got your message and will call you as soon as possible. If the pain is severe, please call us at ${clinic.phone}.`,
    };
  }
  const priority = input.service || input.preferredTime ? "NORMAL" : "LOW";
  return {
    priority,
    summary: `Appointment request${input.service ? ` for ${input.service}` : ""}${input.preferredTime ? `, prefers ${input.preferredTime}` : ""}.`,
    suggested_reply: es
      ? `Hola ${first}, gracias por escribirnos. Te llamaremos en horario laboral para confirmar tu cita.`
      : `Hi ${first}, thanks for reaching out! We'll call you during working hours to confirm your appointment.`,
  };
}

// Safety first: the AI may not downgrade a request the rules flagged as urgent (pain, swelling...),
// unless it is clearly spam (e.g. an SEO pitch that happens to say "pain").
export function mergePriority(rules: Triage["priority"], ai: Triage["priority"]): Triage["priority"] {
  return rules === "URGENT" && ai !== "SPAM" ? "URGENT" : ai;
}
