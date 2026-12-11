// Sample requests, AI chats and 180 days of visits for the public demo.
// Used by the seed script and by the nightly reset, so the demo never runs out of
// fresh data and the "vs previous period" numbers stay realistic.
// No "@/..." imports here: the seed script imports this file directly.
import type { PrismaClient } from "../generated/prisma/client";

const DAY = 86_400_000;
const HOUR = 3_600_000;

type Status = "NEW" | "CONTACTED" | "BOOKED" | "CLOSED";
type Priority = "URGENT" | "NORMAL" | "LOW";

// What patients write, per service: [message, AI summary, priority].
const requestsByService: Record<string, [string, string, Priority][]> = {
  checkup: [
    ["Haven't been to a dentist in two years, would like a check-up and cleaning.", "Overdue check-up and cleaning (last visit 2 years ago).", "NORMAL"],
    ["Need a regular cleaning, I have Delta Dental PPO.", "Routine cleaning, has Delta Dental PPO: check benefits before the visit.", "NORMAL"],
    ["Looking for a family dentist for me and two kids (5 and 9).", "New family: check-ups for a parent and two children (5 and 9).", "NORMAL"],
    ["Gums bleed a bit when I brush, nothing painful.", "Mild gum bleeding when brushing, no pain: check-up and cleaning.", "LOW"],
  ],
  whitening: [
    ["Wedding in two months, how white can you get my teeth?", "Whitening before a wedding in two months.", "NORMAL"],
    ["Coffee stains, interested in in-office whitening.", "Coffee stains, wants in-office whitening.", "LOW"],
    ["Do you do take-home whitening trays as well?", "Asks about take-home whitening trays.", "LOW"],
  ],
  aligners: [
    ["Small gap between my front teeth, are aligners an option?", "Small front-teeth gap, asks if clear aligners fit.", "NORMAL"],
    ["Teeth shifted after braces as a teen, want to fix it.", "Relapse after childhood braces, wants aligners.", "NORMAL"],
    ["How much are aligners and can I pay monthly?", "Clear aligners: asks about price and monthly payments.", "NORMAL"],
  ],
  implants: [
    ["Missing a back tooth for a year, want to discuss an implant.", "One missing back tooth (1 year), wants an implant consultation.", "NORMAL"],
    ["My bridge is loose, maybe time for implants?", "Loose bridge, considering implants instead.", "NORMAL"],
  ],
  veneers: [
    ["Chipped front tooth, interested in a veneer.", "Chipped front tooth, interested in a veneer.", "NORMAL"],
    ["Thinking about veneers for my top front teeth.", "Wants veneers for the upper front teeth.", "LOW"],
  ],
  emergency: [
    ["Sharp pain in a lower molar since last night, can't sleep.", "Sharp molar pain since last night: call back first.", "URGENT"],
    ["Lost a filling and it hurts when I drink something cold.", "Lost filling with cold sensitivity: same-day visit if possible.", "URGENT"],
    ["Swelling on the left side of my jaw since this morning.", "Jaw swelling since this morning: call back first.", "URGENT"],
    ["Broke a tooth on a nut at lunch, sharp edge.", "Broken tooth with a sharp edge: wants to come in today.", "URGENT"],
  ],
};

const firstNames = ["Emma", "Noah", "Olivia", "Lucas", "Chloe", "Ethan", "Grace", "Mason", "Lily", "Owen", "Zoe", "Caleb", "Nora", "Isaac", "Ruby", "Leo", "Hazel", "Eli", "Ivy", "Jack", "Sofia", "Daniel", "Maya", "Henry", "Aria", "Samuel", "Elena", "Mateo", "Clara", "Julian"];
const lastNames = ["Parker", "Hayes", "Brooks", "Reed", "Foster", "Morgan", "Bennett", "Coleman", "Price", "Ward", "Hughes", "Gray", "Sullivan", "Ortiz", "Kim", "Nguyen", "Patel", "Murphy", "Long", "Ramirez", "Fisher", "Shaw"];
const times = ["weekday mornings", "after 5 pm", "Saturday morning", "any time this week", "lunch break", "Friday afternoon"];
const sources: [string, number][] = [["google", 46], ["direct", 24], ["facebook", 9], ["instagram", 8], ["yelp", 8], ["bing", 5]];

// Hand-written recent requests, three of them with the chat that created them.
function recentRequests(now: number) {
  const ago = (h: number) => new Date(now - h * HOUR);
  return [
    {
      lead: { createdAt: ago(1), source: "CHAT", name: "Jordan Blake", phone: "+1 555 0101", service: "emergency", preferredTime: "today", message: "Cracked my molar at lunch, it hurts when I chew.", priority: "URGENT", aiSummary: "Cracked molar with pain when chewing: wants a same-day visit.", aiReply: "Hi Jordan, sorry about your tooth! We'll call you within the next hour to fit you in today. If the pain gets worse, call +1 (555) 014-2290." },
      chat: [
        ["user", "I think I cracked a molar at lunch, it hurts when I chew. Can I come in today?"],
        ["assistant", "I'm sorry, that sounds painful. A cracked tooth counts as a dental emergency: on weekdays we offer same-day emergency visits if you call before 11:00, and the emergency exam is $95. Would you like me to ask the front desk to call you now?", "Emergencies"],
        ["user", "Yes please. Jordan Blake, +1 555 0101."],
        ["assistant", "Thank you, Jordan. I've sent your request to the front desk and marked it urgent: they'll call you shortly to find a time today. Until then, avoid chewing on that side.", "Emergencies"],
      ],
    },
    {
      lead: { createdAt: ago(5), source: "FORM", name: "Ava Thompson", phone: "+1 555 0102", email: "ava@example.com", service: "aligners", preferredTime: "weekday evenings", message: "Interested in clear aligners, how long would it take for a small gap?", priority: "NORMAL", status: "CONTACTED", aiSummary: "Wants clear aligners for a small gap, asks about duration; prefers weekday evenings.", aiReply: "Hi Ava, thanks for your interest! Small gaps often take 6–9 months. We'll call you to book a free 3D scan." },
    },
    {
      lead: { createdAt: ago(9), source: "CHAT", name: "Sofia Ramirez", phone: "+1 555 0107", service: "checkup", preferredTime: "Saturday morning", message: "Do you take Cigna PPO? Would like a cleaning on a Saturday.", priority: "NORMAL", aiSummary: "Cleaning on a Saturday morning, has Cigna PPO (in-network).", aiReply: "Hi Sofia, yes, we're in-network with Cigna PPO. We'll call you to book a Saturday morning cleaning." },
      chat: [
        ["user", "Do you take Cigna PPO?"],
        ["assistant", "Yes, we're in-network with Cigna PPO, as well as Delta Dental PPO, Aetna PPO, MetLife, Guardian and United Concordia. Our front desk checks your benefits before the visit and tells you the expected cost.", "Insurance and payment"],
        ["user", "Great, I'd like a cleaning on a Saturday morning. Sofia Ramirez, +1 555 0107."],
        ["assistant", "Thanks, Sofia! I've passed your request to the front desk. They'll call you to confirm a Saturday morning slot.", "Appointments and policies"],
      ],
    },
    {
      lead: { createdAt: ago(26), source: "FORM", name: "Liam Carter", phone: "+1 555 0103", service: "whitening", preferredTime: "Saturday morning", message: "Wedding in 6 weeks, want whiter teeth.", priority: "NORMAL", status: "BOOKED", aiSummary: "Whitening before a wedding in 6 weeks; prefers Saturday morning.", aiReply: "Hi Liam, congratulations! 6 weeks is plenty of time. We'll call to book your whitening session." },
    },
    {
      lead: { createdAt: ago(50), source: "CHAT", name: "Mia Rossi", phone: "+1 555 0104", service: "checkup", message: "Just moved to Springfield, need a regular dentist for me and my 6-year-old.", priority: "LOW", aiSummary: "New in town, wants check-ups for herself and her 6-year-old child.", aiReply: "Hi Mia, welcome to Springfield! We'd love to see you both. We'll call you to find a time." },
      chat: [
        ["user", "Do you see children? My daughter is 6."],
        ["assistant", "Yes, we see children from their first tooth. Kids' visits are short and playful, and we explain everything before we do it.", "Children"],
        ["user", "Perfect, we just moved here. Mia Rossi, +1 555 0104, check-ups for both of us."],
        ["assistant", "Welcome to Springfield, Mia! I've sent your request to the front desk: they'll call you to book check-ups for you and your daughter.", "First visit"],
      ],
    },
    {
      lead: { createdAt: ago(70), source: "FORM", name: "Growth Agency", email: "offer@seo-growth.example", message: "We can rank your clinic #1 on Google, cheap backlinks package.", priority: "SPAM", status: "CLOSED", aiSummary: "SEO advertising, not a patient.", aiReply: "" },
    },
  ];
}

/** Deletes all requests, chats and visits, then writes fresh sample data ending today. */
export async function resetDemoData(db: PrismaClient) {
  const now = Date.now();
  let seed = 42;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = <T,>(items: T[]) => items[Math.floor(rand() * items.length)];
  const pickWeighted = <T,>(items: [T, number][]) => {
    let r = rand() * items.reduce((a, [, w]) => a + w, 0);
    for (const [v, w] of items) if ((r -= w) <= 0) return v;
    return items[0][0];
  };

  const events: { createdAt: Date; name: string; path: string; locale: string; source: string; device: string; visitor: string }[] = [];
  const leads: object[] = [];
  const services = Object.keys(requestsByService);

  // 180 days, so every range (up to "last 90 days vs the 90 before") has real numbers. Traffic grows slowly.
  const DAYS = 180;
  for (let day = DAYS - 1; day >= 0; day--) {
    const date = new Date(now - day * DAY);
    const weekend = [0, 6].includes(date.getDay());
    const visitors = Math.round((weekend ? 32 : 55) * (0.7 + (DAYS - 1 - day) / 400) * (0.85 + rand() * 0.3));
    for (let v = 0; v < visitors; v++) {
      const at = new Date(date);
      at.setHours(7 + Math.floor(rand() * 15), Math.floor(rand() * 60));
      if (at.getTime() > now - 6 * HOUR) at.setTime(now - 6 * HOUR - rand() * 12 * HOUR);
      const visitor = `demo-${day}-${v}`;
      const source = pickWeighted(sources);
      const device = rand() < 0.63 ? "mobile" : "desktop";
      const locale = rand() < 0.12 ? "es" : "en";
      const views = 1 + Math.floor(rand() * 3);
      for (let i = 0; i < views; i++) events.push({ createdAt: new Date(at.getTime() + i * 40_000), name: "page_view", path: `/${locale}`, locale, source, device, visitor });
      if (rand() < 0.09) events.push({ createdAt: new Date(at.getTime() + 60_000), name: "chat_open", path: `/${locale}`, locale, source, device, visitor });

      if (rand() >= (source === "google" ? 0.045 : source === "direct" ? 0.05 : 0.025)) continue;
      const service = pickWeighted(services.map((s) => [s, s === "checkup" ? 3 : s === "emergency" ? 2 : 1.5] as [string, number]));
      const [message, aiSummary, priority] = pick(requestsByService[service]);
      const ageHours = day * 24;
      const status: Status =
        ageHours > 72
          ? pickWeighted<Status>([["BOOKED", 55], ["CONTACTED", 25], ["CLOSED", 20]])
          : ageHours > 12
            ? pickWeighted<Status>([["CONTACTED", 60], ["NEW", 40]])
            : "NEW";
      const name = `${pick(firstNames)} ${pick(lastNames)}`;
      const first = name.split(" ")[0];
      leads.push({
        createdAt: new Date(at.getTime() + 120_000),
        source: rand() < 0.35 ? "CHAT" : "FORM",
        trafficSource: source,
        name,
        phone: `+1 555 0${110 + Math.floor(rand() * 890)}`,
        service,
        preferredTime: pick(times),
        message,
        locale,
        priority,
        status,
        aiSummary,
        aiReply:
          priority === "URGENT"
            ? `Hi ${first}, sorry to hear that! We'll call you shortly to fit you in as soon as possible.`
            : `Hi ${first}, thanks for reaching out! We'll call you to find a time that suits you.`,
        aiStatus: "ok",
        notifiedAt: new Date(at.getTime() + 125_000),
      });
    }
  }

  await db.lead.deleteMany();
  await db.conversation.deleteMany();
  await db.analyticsEvent.deleteMany();
  // In batches: one insert with ~20k rows would pass Postgres' limit of 65,535 query parameters.
  for (let i = 0; i < events.length; i += 5000) await db.analyticsEvent.createMany({ data: events.slice(i, i + 5000) });
  await db.lead.createMany({ data: leads as never });

  for (const { lead, chat } of recentRequests(now)) {
    const conversation = chat
      ? await db.conversation.create({
          data: {
            createdAt: new Date(lead.createdAt.getTime() - 4 * 60_000),
            messages: {
              create: chat.map(([role, content, source], i) => ({
                createdAt: new Date(lead.createdAt.getTime() - (4 - i) * 60_000),
                role,
                content,
                sources: source ? [{ title: "Clinic handbook", heading: source }] : undefined,
              })),
            },
          },
        })
      : null;
    await db.lead.create({
      data: { ...lead, aiStatus: "ok", notifiedAt: lead.createdAt, conversationId: conversation?.id } as never,
    });
  }

  return { events: events.length, requests: leads.length + recentRequests(now).length };
}
