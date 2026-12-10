import "server-only";
import { db } from "@/lib/db";

// Numbers for the admin analytics page. "Visitors" = unique visitors per day, summed over the range
// (visitor ids change every day by design, so the same person on two days counts twice).

export type DayPoint = { day: string; visitors: number; form: number; chat: number };
export type Row = { key: string; visitors: number; requests: number };

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export async function getAnalytics(days: number) {
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)));
  const prevSince = new Date(since.getTime() - days * 86_400_000);
  const notSpam = { priority: { not: "SPAM" as const } };

  const [daily, prevVisitors, events, leads, prevLeads, bySource, byDevice, services] = await Promise.all([
    db.$queryRaw<{ day: Date; visitors: bigint }[]>`
      select date_trunc('day', "createdAt") as day, count(distinct visitor) as visitors
      from "AnalyticsEvent" where name = 'page_view' and "createdAt" >= ${since}
      group by 1 order by 1`,
    db.$queryRaw<{ visitors: bigint }[]>`
      select count(*) as visitors from (
        select distinct visitor, date_trunc('day', "createdAt") from "AnalyticsEvent"
        where name = 'page_view' and "createdAt" >= ${prevSince} and "createdAt" < ${since}) v`,
    db.analyticsEvent.groupBy({ by: ["name"], where: { createdAt: { gte: since } }, _count: true }),
    db.lead.findMany({
      where: { createdAt: { gte: since }, ...notSpam },
      select: { createdAt: true, source: true, trafficSource: true, service: true, status: true, priority: true },
    }),
    db.lead.count({ where: { createdAt: { gte: prevSince, lt: since }, ...notSpam } }),
    db.$queryRaw<{ source: string; visitors: bigint }[]>`
      select source, count(*) as visitors from (
        select distinct source, visitor, date_trunc('day', "createdAt") from "AnalyticsEvent"
        where name = 'page_view' and "createdAt" >= ${since}) v
      group by source order by 2 desc`,
    db.$queryRaw<{ device: string; visitors: bigint }[]>`
      select device, count(*) as visitors from (
        select distinct device, visitor, date_trunc('day', "createdAt") from "AnalyticsEvent"
        where name = 'page_view' and "createdAt" >= ${since}) v
      group by device`,
    db.service.findMany({ select: { id: true, nameEn: true } }),
  ]);

  // One point per day, including days with no data.
  const points = new Map<string, DayPoint>();
  for (let i = 0; i < days; i++) {
    const key = dayKey(new Date(since.getTime() + i * 86_400_000));
    points.set(key, { day: key, visitors: 0, form: 0, chat: 0 });
  }
  for (const d of daily) {
    const p = points.get(dayKey(d.day));
    if (p) p.visitors = Number(d.visitors);
  }
  for (const l of leads) {
    const p = points.get(dayKey(l.createdAt));
    if (p) p[l.source === "CHAT" ? "chat" : "form"]++;
  }

  const visitors = daily.reduce((a, d) => a + Number(d.visitors), 0);
  const count = (name: string) => events.find((e) => e.name === name)?._count ?? 0;

  // Traffic sources: visitors and the requests they brought.
  const sourceRows = new Map<string, Row>();
  for (const s of bySource) sourceRows.set(s.source, { key: s.source, visitors: Number(s.visitors), requests: 0 });
  for (const l of leads) {
    const row = sourceRows.get(l.trafficSource) ?? { key: l.trafficSource, visitors: 0, requests: 0 };
    row.requests++;
    sourceRows.set(l.trafficSource, row);
  }

  const serviceName = new Map(services.map((s) => [s.id, s.nameEn]));
  const byService = new Map<string, number>();
  for (const l of leads) {
    const key = l.service ? serviceName.get(l.service) ?? l.service : "Not specified";
    byService.set(key, (byService.get(key) ?? 0) + 1);
  }

  const statuses = { NEW: 0, CONTACTED: 0, BOOKED: 0, CLOSED: 0 };
  for (const l of leads) statuses[l.status]++;
  const deviceTotal = byDevice.reduce((a, d) => a + Number(d.visitors), 0);

  return {
    days,
    points: [...points.values()],
    visitors,
    prevVisitors: Number(prevVisitors[0]?.visitors ?? 0),
    pageViews: count("page_view"),
    chatOpens: count("chat_open"),
    requests: leads.length,
    prevRequests: prevLeads,
    urgent: leads.filter((l) => l.priority === "URGENT").length,
    fromChat: leads.filter((l) => l.source === "CHAT").length,
    sources: [...sourceRows.values()].sort((a, b) => b.visitors - a.visitors || b.requests - a.requests),
    services: [...byService.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    statuses,
    mobileShare: deviceTotal ? byDevice.filter((d) => d.device !== "desktop").reduce((a, d) => a + Number(d.visitors), 0) / deviceTotal : 0,
  };
}
