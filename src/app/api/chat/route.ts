import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chatSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { searchKnowledge } from "@/lib/knowledge/search";
import { answerPatient } from "@/lib/ai/assistant";
import { createLead } from "@/lib/leads";
import type { AiTurn } from "@/lib/ai/gemini";

const MAX_HISTORY = 12;

export async function POST(request: Request) {
  const ip = clientIp(request.headers);
  const perMinute = rateLimit(`chat:m:${ip}`, 12, 60_000);
  const perDay = rateLimit(`chat:d:${ip}`, 150, 86_400_000);
  if (!perMinute.ok || !perDay.ok) {
    return NextResponse.json({ error: "Too many messages. Please wait a moment." }, { status: 429 });
  }

  const parsed = chatSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  const { message, locale } = parsed.data;

  let conversation = parsed.data.conversationId
    ? await db.conversation.findUnique({ where: { id: parsed.data.conversationId }, include: { lead: true } })
    : null;
  if (!conversation) conversation = await db.conversation.create({ data: { locale }, include: { lead: true } });

  await db.message.create({ data: { conversationId: conversation.id, role: "user", content: message } });

  const history = await db.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: MAX_HISTORY,
  });
  const turns: AiTurn[] = history.reverse().map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", text: m.content }));

  // Search with the new message plus the previous question, so follow-ups like "and for kids?" still find context.
  const previousUser = history.filter((m) => m.role === "user").slice(-2, -1)[0]?.content ?? "";
  const passages = await searchKnowledge(`${message} ${previousUser}`.trim());

  const answer = await answerPatient(turns, passages, locale);
  const sources = answer.used_sources.map((n) => passages[n - 1]).map((p) => ({ title: p.docTitle, heading: p.heading }));

  await db.message.create({
    data: { conversationId: conversation.id, role: "assistant", content: answer.reply, sources, aiStatus: answer.aiStatus },
  });
  await db.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });

  let leadCreated = false;
  if (answer.lead?.complete && answer.lead.name && answer.lead.phone && !conversation.lead) {
    const transcript = turns
      .filter((t) => t.role === "user")
      .map((t) => t.text)
      .join(" | ")
      .slice(0, 1500);
    await createLead({
      source: "CHAT",
      name: answer.lead.name.slice(0, 80),
      phone: answer.lead.phone.slice(0, 30),
      email: answer.lead.email || undefined,
      service: answer.lead.service || undefined,
      preferredTime: answer.lead.preferred_time || undefined,
      message: transcript,
      locale,
      conversationId: conversation.id,
      trafficSource: parsed.data.source,
    });
    leadCreated = true;
  }

  return NextResponse.json({
    conversationId: conversation.id,
    reply: answer.reply,
    intent: answer.intent,
    sources,
    leadCreated,
    ai: answer.aiStatus === "ok",
  });
}
