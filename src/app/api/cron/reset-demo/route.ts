import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { CONTENT_TAG } from "@/lib/content";
import { writeDefaultContent } from "@/lib/content-defaults";

// Vercel Cron calls this every night (see vercel.json) with "Authorization: Bearer $CRON_SECRET".
// In the public demo anyone can edit prices and doctors, so the original content is restored daily.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (process.env.DEMO_MODE !== "true") return NextResponse.json({ skipped: "DEMO_MODE is off" });
  await writeDefaultContent(db);
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, resetAt: new Date().toISOString() });
}
