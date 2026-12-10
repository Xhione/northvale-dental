// Fills the database with the admin account, the demo account, the clinic handbook
// for the AI assistant and a few example requests. Safe to run many times.
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { chunkText } from "../src/lib/knowledge/chunk";
import { defaultServices, writeDefaultContent } from "../src/lib/content-defaults";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@northvale.example").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) throw new Error("Set ADMIN_PASSWORD (8+ characters) in .env first");

  await db.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
    create: { email: adminEmail, name: "Clinic Admin", passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
  });
  await db.user.upsert({
    where: { email: "demo@northvale.example" },
    update: {},
    // The demo user can't log in with a password; only via the "Try the demo" button.
    create: { email: "demo@northvale.example", name: "Demo Visitor", passwordHash: "!", role: "DEMO" },
  });

  // Built-in knowledge: the clinic handbook.
  await db.knowledgeDoc.deleteMany({ where: { isBuiltIn: true } });
  const handbook = readFileSync(path.join(__dirname, "clinic-handbook.md"), "utf8");
  const chunks = chunkText(handbook, "Clinic handbook");
  await db.knowledgeDoc.create({
    data: {
      title: "Clinic handbook",
      kind: "markdown",
      isBuiltIn: true,
      sizeBytes: Buffer.byteLength(handbook),
      chunks: { create: chunks.map((c, i) => ({ position: i, heading: c.heading, content: c.content })) },
    },
  });

  // Website content (services, prices, doctors) the clinic edits in the admin panel. Kept if already edited.
  if ((await db.service.count()) === 0) await writeDefaultContent(db);

  if (process.argv.includes("--demo-analytics")) await seedDemoAnalytics();

  // Example requests so the admin panel is not empty.
  if ((await db.lead.count()) === 0) {
    const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);
    await db.lead.createMany({
      data: [
        { createdAt: hoursAgo(1), source: "CHAT", name: "Jordan Blake", phone: "+1 555 0101", service: "emergency", preferredTime: "today", message: "Cracked my molar at lunch, it hurts when I chew", priority: "URGENT", aiSummary: "Cracked molar with pain when chewing: wants a same-day visit.", aiReply: "Hi Jordan, sorry about your tooth! We'll call you within the next hour to fit you in today. If the pain gets worse, call +1 (555) 014-2290.", aiStatus: "ok" },
        { createdAt: hoursAgo(5), source: "FORM", name: "Ava Thompson", phone: "+1 555 0102", email: "ava@example.com", service: "aligners", preferredTime: "weekday evenings", message: "Interested in clear aligners, how long would it take for a small gap?", priority: "NORMAL", status: "CONTACTED", aiSummary: "Wants clear aligners for a small gap, asks about duration; prefers weekday evenings.", aiReply: "Hi Ava, thanks for your interest! Small gaps often take 6–9 months. We'll call you to book a free 3D scan.", aiStatus: "ok" },
        { createdAt: hoursAgo(26), source: "FORM", name: "Liam Carter", phone: "+1 555 0103", service: "whitening", preferredTime: "Saturday morning", message: "Wedding in 6 weeks, want whiter teeth", priority: "NORMAL", status: "BOOKED", aiSummary: "Whitening before a wedding in 6 weeks; prefers Saturday morning.", aiReply: "Hi Liam, congratulations! 6 weeks is plenty of time. We'll call to book your whitening session.", aiStatus: "ok" },
        { createdAt: hoursAgo(50), source: "CHAT", name: "Mia Rossi", phone: "+1 555 0104", service: "checkup", message: "Just moved to Springfield, need a regular dentist for me and my 6-year-old", priority: "LOW", aiSummary: "New in town, wants check-ups for herself and her 6-year-old child.", aiReply: "Hi Mia, welcome to Springfield! We'd love to see you both. We'll call you to find a time.", aiStatus: "ok" },
        { createdAt: hoursAgo(70), source: "FORM", name: "Growth Agency", email: "offer@seo-growth.example", message: "We can rank your clinic #1 on Google, cheap backlinks package", priority: "SPAM", status: "CLOSED", aiSummary: "SEO advertising, not a patient.", aiReply: "", aiStatus: "ok" },
      ],
    });
  }

  console.log(`Seed done: admin ${adminEmail}, demo account, handbook with ${chunks.length} passages.`);
}

// Optional: 30 days of made-up visits and requests, so the analytics page has something to show in the demo.
// Run: npm run db:seed -- --demo-analytics   (skipped if analytics data already exists)
async function seedDemoAnalytics() {
  if ((await db.analyticsEvent.count()) > 0) return console.log("Analytics data exists, demo analytics skipped.");
  let seed = 42;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pickWeighted = <T,>(items: [T, number][]) => {
    let r = rand() * items.reduce((a, [, w]) => a + w, 0);
    for (const [v, w] of items) if ((r -= w) <= 0) return v;
    return items[0][0];
  };
  const sources: [string, number][] = [["google", 46], ["direct", 24], ["facebook", 9], ["instagram", 8], ["yelp", 8], ["bing", 5]];
  const firstNames = ["Emma", "Noah", "Olivia", "Lucas", "Chloe", "Ethan", "Grace", "Mason", "Lily", "Owen", "Zoe", "Caleb", "Nora", "Isaac", "Ruby", "Leo", "Hazel", "Eli", "Ivy", "Jack"];
  const lastNames = ["Parker", "Hayes", "Brooks", "Reed", "Foster", "Morgan", "Bennett", "Coleman", "Price", "Ward", "Hughes", "Gray"];
  const events: { createdAt: Date; name: string; path: string; locale: string; source: string; device: string; visitor: string }[] = [];
  const leads: object[] = [];

  for (let day = 29; day >= 0; day--) {
    const date = new Date(Date.now() - day * 86_400_000);
    const weekend = [0, 6].includes(date.getDay());
    const visitors = Math.round((weekend ? 32 : 55) * (0.75 + (29 - day) / 60) * (0.85 + rand() * 0.3));
    for (let v = 0; v < visitors; v++) {
      const at = new Date(date);
      at.setHours(7 + Math.floor(rand() * 15), Math.floor(rand() * 60));
      if (at > new Date()) at.setTime(Date.now() - rand() * 3_600_000);
      const visitor = `demo-${day}-${v}`;
      const source = pickWeighted(sources);
      const device = rand() < 0.63 ? "mobile" : "desktop";
      const locale = rand() < 0.12 ? "es" : "en";
      const views = 1 + Math.floor(rand() * 3);
      for (let i = 0; i < views; i++) events.push({ createdAt: new Date(at.getTime() + i * 40_000), name: "page_view", path: `/${locale}`, locale, source, device, visitor });
      if (rand() < 0.09) events.push({ createdAt: new Date(at.getTime() + 60_000), name: "chat_open", path: `/${locale}`, locale, source, device, visitor });
      const converts = rand() < (source === "google" ? 0.045 : source === "direct" ? 0.05 : 0.025);
      if (converts) {
        const service = defaultServices[Math.floor(rand() * defaultServices.length)].id;
        const urgent = service === "emergency" || rand() < 0.08;
        const age = day * 24;
        const status = age > 72 ? pickWeighted<"BOOKED" | "CONTACTED" | "CLOSED">([["BOOKED", 55], ["CONTACTED", 25], ["CLOSED", 20]]) : age > 12 ? pickWeighted<"CONTACTED" | "NEW">([["CONTACTED", 60], ["NEW", 40]]) : "NEW";
        const name = `${firstNames[Math.floor(rand() * firstNames.length)]} ${lastNames[Math.floor(rand() * lastNames.length)]}`;
        leads.push({
          createdAt: new Date(at.getTime() + 120_000),
          source: rand() < 0.35 ? "CHAT" : "FORM",
          trafficSource: source,
          name,
          phone: `+1 555 01${String(Math.floor(rand() * 100)).padStart(2, "0")}`,
          service,
          message: urgent ? "Sharp pain since yesterday, would like to come in soon." : "I'd like to book a visit.",
          locale,
          priority: urgent ? "URGENT" : rand() < 0.75 ? "NORMAL" : "LOW",
          status,
          aiSummary: urgent ? "Pain since yesterday: call back first." : `Wants to book: ${service}.`,
          aiReply: `Hi ${name.split(" ")[0]}, thanks for reaching out! We'll call you to find a time.`,
          aiStatus: "ok",
          notifiedAt: new Date(at.getTime() + 125_000),
        });
      }
    }
  }
  await db.analyticsEvent.createMany({ data: events });
  await db.lead.createMany({ data: leads as never });
  console.log(`Demo analytics: ${events.length} events, ${leads.length} requests over 30 days.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
