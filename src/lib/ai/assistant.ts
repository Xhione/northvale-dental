import "server-only";
import { clinic } from "@/lib/clinic";
import { getSiteContent, type SiteContent } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import type { Passage } from "@/lib/knowledge/search";
import { AiError, aiEnabled, generateJson, type AiTurn } from "./gemini";
import { fallbackAnswer, type AssistantAnswer } from "./fallback";

export type { AssistantAnswer };

const schema = (serviceIds: string[]) => ({
  type: "object",
  additionalProperties: false,
  required: ["reply", "intent", "used_sources", "lead"],
  properties: {
    reply: { type: "string", description: "Answer to the patient, 1-5 short sentences, in the patient's language." },
    intent: { type: "string", enum: ["question", "booking", "emergency", "human", "other"] },
    used_sources: { type: "array", items: { type: "integer" }, description: "Numbers of the passages you used." },
    lead: {
      type: "object",
      additionalProperties: false,
      required: ["name", "phone", "email", "service", "preferred_time", "complete"],
      properties: {
        name: { type: "string" },
        phone: { type: "string" },
        email: { type: "string" },
        service: { type: "string", enum: ["", ...serviceIds], description: "Service code from the price list" },
        preferred_time: { type: "string" },
        complete: { type: "boolean", description: "true only when name AND phone are known and the patient wants an appointment" },
      },
    },
  },
});

// The price list comes from the admin panel, so the assistant always quotes current prices.
export function clinicFacts(content: SiteContent): string {
  const list = content.services.map((s) => `- ${s.id} (${s.name}): ${s.price}, ${s.duration}`).join("\n");
  const plans = content.plans.map((p) => `- ${p.name}: ${p.price} / ${p.unit} (${p.features.join("; ")})`).join("\n");
  const team = content.doctors.map((d) => `- ${d.name}: ${d.role}, ${d.years} years in practice`).join("\n");
  return `Clinic: ${clinic.name}
Address: ${clinic.address}
Phone: ${clinic.phone}
Opening hours: ${clinic.hours.map((h) => `${h.days} ${h.time}`).join("; ")}
Emergencies: ${clinic.emergency}
Insurance accepted (PPO): ${clinic.insurance.join(", ")}
Services and prices (code: price, duration):
${list}
Plans:
${plans}
Dentists:
${team}`;
}

function systemPrompt(passages: Passage[], locale: string, content: SiteContent): string {
  const knowledge = passages.length
    ? passages.map((p, i) => `[${i + 1}] (${p.docTitle}${p.heading ? " / " + p.heading : ""})\n${p.content}`).join("\n\n")
    : "(no matching passages)";
  return `You are the friendly front-desk assistant of a dental clinic. You chat with patients on the clinic website.

CORE FACTS (always true and always current):
${clinicFacts(content)}

KNOWLEDGE BASE PASSAGES (from documents uploaded by the clinic):
${knowledge}

RULES:
- If a passage shows a different price, doctor or service than the core facts, trust the core facts (they are the clinic's live price list).
- Answer ONLY from the core facts and the passages. If the answer is not there, say you are not sure and offer a call back or the phone number. Never invent prices, discounts, doctors or medical facts.
- Do not diagnose. For pain, swelling, bleeding or a broken tooth: intent "emergency", show empathy, give the phone number and the same-day emergency rule.
- Booking: if the patient wants an appointment, ask for their name and phone number (and preferred time) in a natural way, one or two things at a time. Set lead.complete = true only when you have name AND phone. Do not promise an exact time: the front desk will call to confirm.
- Fill "lead" with whatever the patient already told you in this conversation; use "" when unknown.
- used_sources: numbers of the passages you actually used (empty if none).
- Reply in the patient's language (site language: ${locale}). Short, warm, plain text, no markdown headings.`;
}

export async function answerPatient(turns: AiTurn[], passages: Passage[], locale: string): Promise<AssistantAnswer & { aiStatus: string }> {
  const lastQuestion = turns[turns.length - 1]?.text ?? "";
  const content = await getSiteContent(isLocale(locale) ? locale : "en");
  if (!aiEnabled()) return { ...fallbackAnswer(lastQuestion, passages, locale, content.services), aiStatus: "fallback: AI not configured" };
  try {
    const answer = await generateJson<AssistantAnswer>({
      system: systemPrompt(passages, locale, content),
      turns,
      schema: schema(content.services.map((s) => s.id)),
    });
    const used = (answer.used_sources ?? []).filter((n) => Number.isInteger(n) && n >= 1 && n <= passages.length);
    return { ...answer, used_sources: [...new Set(used)], aiStatus: "ok" };
  } catch (e) {
    const reason = e instanceof AiError ? e.message : "unexpected error";
    return { ...fallbackAnswer(lastQuestion, passages, locale, content.services), aiStatus: `fallback: ${reason}` };
  }
}
