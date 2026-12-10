import "server-only";
import { clinic } from "@/lib/clinic";

type LeadForAlert = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  service: string | null;
  preferredTime: string | null;
  message: string;
  priority: string;
  aiSummary: string;
  source: string;
};

const ICON: Record<string, string> = { URGENT: "🔴 URGENT", NORMAL: "🟢 New", LOW: "⚪ Low", SPAM: "🚫 Spam" };

export function alertText(lead: LeadForAlert, adminUrl: string) {
  return [
    `${ICON[lead.priority] ?? "New"} request · ${lead.source === "CHAT" ? "AI chat" : "website form"}`,
    "",
    `👤 ${lead.name}`,
    `📞 ${lead.phone || "—"}`,
    lead.email ? `✉️ ${lead.email}` : null,
    lead.service ? `🦷 ${lead.service}` : null,
    lead.preferredTime ? `🕒 ${lead.preferredTime}` : null,
    "",
    `📝 ${lead.aiSummary}`,
    lead.message ? `💬 "${lead.message.slice(0, 300)}"` : null,
    "",
    `Open: ${adminUrl}/admin/leads/${lead.id}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

// Sends the alert to Telegram and/or email if they are configured. Never throws.
export async function notifyNewLead(lead: LeadForAlert): Promise<{ telegram: boolean; email: boolean }> {
  if (lead.priority === "SPAM") return { telegram: false, email: false };
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const text = alertText(lead, site);
  const result = { telegram: false, email: false };

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (token && chatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(8000),
      });
      result.telegram = res.ok;
    } catch {
      /* alert failures must never block the visitor */
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL_TO;
  if (resendKey && to) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${resendKey}` },
        body: JSON.stringify({
          from: process.env.NOTIFY_EMAIL_FROM || `${clinic.name} <onboarding@resend.dev>`,
          to: [to],
          subject: `${ICON[lead.priority] ?? "New"} request from ${lead.name}`,
          text,
        }),
        signal: AbortSignal.timeout(8000),
      });
      result.email = res.ok;
    } catch {
      /* ignore */
    }
  }
  return result;
}
