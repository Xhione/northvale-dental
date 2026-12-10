import "server-only";
import { clinic } from "@/lib/clinic";
import { AiError, aiEnabled, generateJson } from "./gemini";
import { triageByRules, type Triage, type TriageInput } from "./triage-rules";

export type { Triage, TriageInput };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["priority", "summary", "suggested_reply"],
  properties: {
    priority: { type: "string", enum: ["URGENT", "NORMAL", "LOW", "SPAM"] },
    summary: { type: "string", description: "One sentence for the front desk." },
    suggested_reply: { type: "string", description: "2-3 sentence SMS/email the receptionist can send, in the patient's language." },
  },
};

const SYSTEM = `You sort appointment requests for ${clinic.name}, a dental clinic.
Priority:
- URGENT: pain, swelling, bleeding, broken/knocked-out tooth, infection signs, or "today/asap".
- NORMAL: wants a specific treatment or a visit soon.
- LOW: general question, price shopping, "sometime later".
- SPAM: advertising, SEO/marketing offers, links, nonsense, not a patient.
summary: one sentence for the front desk (what they need + urgency).
suggested_reply: short friendly reply the receptionist can send, in the patient's language, no exact times promised. Phone: ${clinic.phone}.`;

export async function triageLead(input: TriageInput): Promise<Triage & { aiStatus: string }> {
  if (!aiEnabled()) return { ...triageByRules(input), aiStatus: "rules: AI not configured" };
  try {
    const result = await generateJson<Triage>({
      system: SYSTEM,
      turns: [{ role: "user", text: JSON.stringify(input) }],
      schema: SCHEMA,
      maxOutputTokens: 800,
    });
    return { ...result, aiStatus: "ok" };
  } catch (e) {
    return { ...triageByRules(input), aiStatus: `rules: ${e instanceof AiError ? e.message : "unexpected error"}` };
  }
}
