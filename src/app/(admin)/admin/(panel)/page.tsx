import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, Bot, CalendarCheck, Inbox, MessagesSquare } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { aiEnabled } from "@/lib/ai/gemini";
import { Card, daysAgo, PageHeader, PriorityBadge, Skeleton, StatusBadge, timeAgo } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const viewer = await requireViewer();
  const weekAgo = daysAgo(7);

  const [newCount, urgentOpen, weekLeads, booked, chats, chatLeads, latest, bySource] = await Promise.all([
    db.lead.count({ where: { status: "NEW", priority: { not: "SPAM" } } }),
    db.lead.count({ where: { priority: "URGENT", status: { in: ["NEW", "CONTACTED"] } } }),
    db.lead.count({ where: { createdAt: { gte: weekAgo }, priority: { not: "SPAM" } } }),
    db.lead.count({ where: { status: "BOOKED" } }),
    db.conversation.count({ where: { createdAt: { gte: weekAgo } } }),
    db.lead.count({ where: { source: "CHAT" } }),
    db.lead.findMany({ where: { priority: { not: "SPAM" } }, orderBy: [{ createdAt: "desc" }], take: 6 }),
    db.lead.groupBy({ by: ["priority"], _count: true }),
  ]);
  const total = bySource.reduce((s, r) => s + r._count, 0) || 1;

  const stats = [
    { label: "New requests", value: newCount, icon: Inbox, href: "/admin/leads?status=NEW" },
    { label: "Urgent & open", value: urgentOpen, icon: AlertTriangle, href: "/admin/leads?priority=URGENT", alert: urgentOpen > 0 },
    { label: "Requests this week", value: weekLeads, icon: CalendarCheck, href: "/admin/leads" },
    { label: "AI chats this week", value: chats, icon: MessagesSquare, href: "/admin/conversations" },
  ];

  return (
    <>
      <PageHeader title={`Good day, ${viewer.name.split(" ")[0]}`} subtitle="Here is what happened at the front desk." />

      {!aiEnabled() && (
        <p className="mt-6 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Bot className="mt-0.5 size-4 shrink-0" />
          AI is not connected (no GEMINI_API_KEY). The chat answers from the knowledge base and requests are sorted by simple rules.
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, alert }) => (
          <Link key={label} href={href}>
            <Card className={`p-5 transition hover:shadow-soft ${alert ? "border-red-200 bg-red-50/40" : ""}`}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink-soft">{label}</p>
                <Icon className={`size-5 ${alert ? "text-red-500" : "text-brand-600"}`} aria-hidden />
              </div>
              <p className="mt-3 font-display text-4xl font-semibold">{value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-semibold">Latest requests</h2>
            <Link href="/admin/leads" className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
              All requests <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {latest.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{l.name}</span>
                      <PriorityBadge value={l.priority} />
                      <StatusBadge value={l.status} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-ink-soft">{l.aiSummary}</p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-soft">{timeAgo(l.createdAt)}</span>
                </Link>
              </li>
            ))}
            {latest.length === 0 && <li className="px-5 py-10 text-center text-ink-soft">No requests yet.</li>}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Requests by AI priority</h2>
            <div className="mt-4 space-y-3">
              {(["URGENT", "NORMAL", "LOW", "SPAM"] as const).map((p) => {
                const count = bySource.find((r) => r.priority === p)?._count ?? 0;
                return (
                  <div key={p}>
                    <div className="flex justify-between text-sm">
                      <PriorityBadge value={p} />
                      <span className="font-semibold">{count}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${{ URGENT: "bg-red-400", NORMAL: "bg-emerald-400", LOW: "bg-slate-400", SPAM: "bg-zinc-300" }[p]}`}
                        style={{ width: `${(count / total) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">Results</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-ink-soft">Booked visits</dt>
                <dd className="font-display text-3xl font-semibold">{booked}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Leads from AI chat</dt>
                <dd className="font-display text-3xl font-semibold">{chatLeads}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
