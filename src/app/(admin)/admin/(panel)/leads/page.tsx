import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bot, FileText, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { cn } from "@/lib/format";
import type { LeadPriority, LeadStatus, Prisma } from "@/generated/prisma/client";
import { Card, PageHeader, PriorityBadge, Skeleton, StatusBadge, timeAgo } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Requests" };

const PRIORITIES = ["URGENT", "NORMAL", "LOW", "SPAM"] as const;
const STATUSES = ["NEW", "CONTACTED", "BOOKED", "CLOSED"] as const;

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <>
      <PageHeader title="Requests" subtitle="Form and chat requests, sorted by AI priority." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <LeadList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LeadList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireViewer();
  const sp = await searchParams;
  const priority = PRIORITIES.find((p) => p === sp.priority);
  const status = STATUSES.find((s) => s === sp.status);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";

  const where: Prisma.LeadWhereInput = {
    ...(priority ? { priority: priority as LeadPriority } : { priority: { not: "SPAM" } }),
    ...(status ? { status: status as LeadStatus } : {}),
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { message: { contains: q, mode: "insensitive" } }] }
      : {}),
  };

  // Urgent first, then newest. Enum order in the schema is URGENT, NORMAL, LOW, SPAM.
  const leads = await db.lead.findMany({ where, orderBy: [{ priority: "asc" }, { createdAt: "desc" }], take: 100 });

  const href = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { priority, status, q: q || undefined, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return `/admin/leads${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Chip href={href({ priority: undefined })} active={!priority}>All (no spam)</Chip>
        {PRIORITIES.map((p) => (
          <Chip key={p} href={href({ priority: p })} active={priority === p}>
            {p.charAt(0) + p.slice(1).toLowerCase()}
          </Chip>
        ))}
        <span className="mx-2 h-5 w-px bg-line" />
        <Chip href={href({ status: undefined })} active={!status}>Any status</Chip>
        {STATUSES.map((s) => (
          <Chip key={s} href={href({ status: s })} active={status === s}>
            {s.charAt(0) + s.slice(1).toLowerCase()}
          </Chip>
        ))}
        <form action="/admin/leads" className="ml-auto">
          {priority && <input type="hidden" name="priority" value={priority} />}
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, phone, text…"
            className="w-60 rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand-500"
          />
        </form>
      </div>

      <Card className="mt-5 overflow-hidden">
        <ul className="divide-y divide-line">
          {leads.map((l) => (
            <li key={l.id}>
              <Link href={`/admin/leads/${l.id}`} className="grid gap-2 px-5 py-4 hover:bg-slate-50 md:grid-cols-[1.2fr_2fr_auto] md:items-center md:gap-6">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                    <Phone className="size-3.5" /> {l.phone || "—"}
                  </p>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge value={l.priority} />
                    <StatusBadge value={l.status} />
                    <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
                      {l.source === "CHAT" ? <Bot className="size-3.5" /> : <FileText className="size-3.5" />}
                      {l.source === "CHAT" ? "AI chat" : "Form"}
                    </span>
                    {l.service && <span className="text-xs text-ink-soft">· {l.service}</span>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-ink">{l.aiSummary}</p>
                </div>
                <span className="text-xs text-ink-soft md:text-right">{timeAgo(l.createdAt)}</span>
              </Link>
            </li>
          ))}
          {leads.length === 0 && <li className="px-5 py-14 text-center text-ink-soft">No requests match these filters.</li>}
        </ul>
      </Card>
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-sm font-medium transition",
        active ? "bg-brand-800 text-mist" : "border border-line bg-white text-ink-soft hover:text-ink"
      )}
    >
      {children}
    </Link>
  );
}
