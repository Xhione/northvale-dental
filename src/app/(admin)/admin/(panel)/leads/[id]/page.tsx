import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Bell, Bot, Clock, Mail, Phone, Sparkles, Stethoscope } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { cn } from "@/lib/format";
import { updateLeadPriority, updateLeadStatus } from "../../../actions";
import { Card, PriorityBadge, Skeleton, StatusBadge, timeAgo } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";

export const metadata: Metadata = { title: "Request" };

export default function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <>
      <Link href="/admin/leads" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand-700">
        <ArrowLeft className="size-4" /> All requests
      </Link>
      <Suspense fallback={<Skeleton rows={4} />}>
        <LeadDetail params={params} />
      </Suspense>
    </>
  );
}

async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer();
  const { id } = await params;
  const lead = await db.lead.findUnique({
    where: { id },
    include: { conversation: { include: { messages: { orderBy: { createdAt: "asc" } } } } },
  });
  if (!lead) notFound();

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge value={lead.priority} />
            <StatusBadge value={lead.status} />
            <span className="text-sm text-ink-soft">
              {lead.source === "CHAT" ? "via AI chat" : "via website form"} · {timeAgo(lead.createdAt)} ·{" "}
              {lead.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold">{lead.name}</h1>
          <dl className="mt-5 grid gap-3 text-[15px] sm:grid-cols-2">
            <Info icon={Phone} label="Phone">{lead.phone ? <a className="text-brand-700 hover:underline" href={`tel:${lead.phone}`}>{lead.phone}</a> : "—"}</Info>
            <Info icon={Mail} label="Email">{lead.email ? <a className="text-brand-700 hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a> : "—"}</Info>
            <Info icon={Stethoscope} label="Service">{lead.service ?? "—"}</Info>
            <Info icon={Clock} label="Preferred time">{lead.preferredTime ?? "—"}</Info>
          </dl>
          {lead.message && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Patient wrote</p>
              <p className="mt-1.5 whitespace-pre-line text-[15px]">{lead.message}</p>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line bg-brand-50/60 px-6 py-4">
            <Sparkles className="size-4 text-brand-700" />
            <h2 className="font-semibold">AI assistant</h2>
            <span className="ml-auto text-xs text-ink-soft">{lead.aiStatus === "ok" ? "Gemini" : lead.aiStatus}</span>
          </div>
          <div className="space-y-5 p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Summary</p>
              <p className="mt-1.5 text-[15px]">{lead.aiSummary}</p>
            </div>
            {lead.aiReply && (
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Suggested reply</p>
                  <CopyButton text={lead.aiReply} />
                </div>
                <p className="mt-1.5 rounded-xl border border-brand-100 bg-white p-4 text-[15px]">{lead.aiReply}</p>
              </div>
            )}
          </div>
        </Card>

        {lead.conversation && (
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <Bot className="size-4 text-brand-700" /> Chat transcript
            </h2>
            <div className="mt-4 space-y-2.5">
              {lead.conversation.messages.map((m) => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <p
                    className={cn(
                      "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2 text-sm",
                      m.role === "user" ? "bg-brand-800 text-mist" : "bg-slate-100 text-ink"
                    )}
                  >
                    {m.content}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="font-semibold">Status</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {(["NEW", "CONTACTED", "BOOKED", "CLOSED"] as const).map((s) => (
              <form key={s} action={updateLeadStatus}>
                <input type="hidden" name="id" value={lead.id} />
                <input type="hidden" name="status" value={s} />
                <button
                  className={cn(
                    "w-full rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                    lead.status === s ? "bg-brand-800 text-mist" : "border border-line bg-white text-ink-soft hover:border-brand-500 hover:text-ink"
                  )}
                >
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              </form>
            ))}
          </div>
          <h2 className="mt-6 font-semibold">Priority</h2>
          <p className="mt-1 text-sm text-ink-soft">Set by AI. Change it if the AI got it wrong.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["URGENT", "NORMAL", "LOW", "SPAM"] as const).map((p) => (
              <form key={p} action={updateLeadPriority}>
                <input type="hidden" name="id" value={lead.id} />
                <input type="hidden" name="priority" value={p} />
                <button className={cn("rounded-full transition", lead.priority === p ? "ring-2 ring-brand-600 ring-offset-2" : "opacity-60 hover:opacity-100")}>
                  <PriorityBadge value={p} />
                </button>
              </form>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold">
            <Bell className="size-4 text-brand-700" /> Alerts
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {lead.notifiedAt
              ? `Team notified by Telegram / email ${timeAgo(lead.notifiedAt)}.`
              : lead.priority === "SPAM"
                ? "Spam: no alert sent."
                : "No alert sent (Telegram / email not configured)."}
          </p>
        </Card>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, children }: { icon: typeof Phone; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 text-ink-soft" aria-hidden />
      <div>
        <dt className="text-xs text-ink-soft">{label}</dt>
        <dd className="font-medium">{children}</dd>
      </div>
    </div>
  );
}
