import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { cleanSource, deviceFromUserAgent, isBot } from "@/lib/traffic-source";

const eventSchema = z.object({
  name: z.enum(["page_view", "chat_open"]),
  path: z.string().max(200).regex(/^\/[\w/-]*$/).default("/"),
  locale: z.enum(["en", "es"]).default("en"),
  source: z.string().max(60).optional(),
});

// Counts a visit without cookies: the visitor id is a hash of IP + browser + today's date + a secret,
// so the same person is one visitor per day and cannot be recognised later or across days.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return new NextResponse(null, { status: 204 });
  const ip = clientIp(req.headers);
  if (!rateLimit(`track:${ip}`, 60, 60_000).ok) return new NextResponse(null, { status: 204 });

  const parsed = eventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256")
    .update(`${ip}|${ua}|${day}|${process.env.AUTH_SECRET ?? ""}`)
    .digest("hex")
    .slice(0, 20);

  await db.analyticsEvent
    .create({
      data: {
        name: parsed.data.name,
        path: parsed.data.path,
        locale: parsed.data.locale,
        source: cleanSource(parsed.data.source),
        device: deviceFromUserAgent(ua),
        visitor,
      },
    })
    .catch((e) => console.error("[track] failed", e));
  return new NextResponse(null, { status: 204 });
}
