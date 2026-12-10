import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { aiEnabled } from "@/lib/ai/gemini";
import { triageLead } from "@/lib/ai/triage";
import { mergePriority, triageByRules, type TriageInput } from "@/lib/ai/triage-rules";
import { notifyNewLead } from "@/lib/notify";
import { cleanSource } from "@/lib/traffic-source";
import type { LeadPriority, LeadSource } from "@/generated/prisma/client";

type NewLead = {
  source: LeadSource;
  name: string;
  phone?: string;
  email?: string;
  service?: string;
  preferredTime?: string;
  message: string;
  locale: string;
  conversationId?: string;
  trafficSource?: string;
};

export const AI_PENDING = "pending: AI is sorting this request";

// Saves a request right away with a fast rule-based priority, so the visitor gets an instant answer.
// The AI sorting and the team alert run in the background after the response is sent.
// Used by the booking form and the chat.
export async function createLead(input: NewLead) {
  const triageInput: TriageInput = {
    name: input.name,
    message: input.message,
    service: input.service,
    preferredTime: input.preferredTime,
    locale: input.locale,
  };
  const rules = triageByRules(triageInput);
  const useAi = aiEnabled();

  const lead = await db.lead.create({
    data: {
      source: input.source,
      name: input.name,
      phone: input.phone,
      email: input.email,
      service: input.service,
      preferredTime: input.preferredTime,
      message: input.message,
      locale: input.locale,
      conversationId: input.conversationId,
      trafficSource: cleanSource(input.trafficSource),
      priority: rules.priority as LeadPriority,
      aiSummary: rules.summary,
      aiReply: rules.suggested_reply,
      aiStatus: useAi ? AI_PENDING : "rules: AI not configured",
    },
  });

  after(async () => {
    try {
      let current = lead;
      if (useAi) {
        const ai = await triageLead(triageInput);
        current = await db.lead.update({
          where: { id: lead.id },
          data: {
            priority: mergePriority(rules.priority, ai.priority) as LeadPriority,
            aiSummary: ai.summary,
            aiReply: ai.suggested_reply,
            aiStatus: ai.aiStatus,
          },
        });
      }
      const sent = await notifyNewLead(current);
      if (sent.telegram || sent.email) {
        await db.lead.update({ where: { id: lead.id }, data: { notifiedAt: new Date() } });
      }
    } catch (e) {
      console.error("[leads] background sorting/alert failed", e);
    }
  });

  return lead;
}
