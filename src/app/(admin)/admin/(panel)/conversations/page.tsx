import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bot, UserCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { cn } from "@/lib/format";
import { Card, PageHeader, Skeleton, timeAgo } from "@/components/admin/ui";

export const metadata: Metadata = { title: "AI chats" };

export default function ConversationsPage({ searchParams }: PageProps<"/admin/conversations">) {
  return (
    <>
      <PageHeader title="AI chats" subtitle="What visitors ask the assistant. Great for finding missing FAQ answers." />
      <Suspense fallback={<Skeleton rows={5} />}>
        <Conversations searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Conversations({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireViewer();
  const sp = await searchParams;
  const list = await db.conversation.findMany({
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      lead: { select: { id: true, name: true } },
      _count: { select: { messages: true } },
      messages: { where: { role: "user" }, orderBy: { createdAt: "asc" }, take: 1, select: { content: true } },
    },
  });
  const selectedId = typeof sp.id === "string" ? sp.id : list[0]?.id;
  const selected = selectedId
    ? await db.conversation.findUnique({ where: { id: selectedId }, include: { messages: { orderBy: { createdAt: "asc" } }, lead: true } })
    : null;

  if (!list.length) {
    return <Card className="mt-8 p-12 text-center text-ink-soft">No chats yet. Open the website and ask the assistant something.</Card>;
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <Card className="overflow-hidden">
        <ul className="max-h-[70dvh] divide-y divide-line overflow-y-auto">
          {list.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/conversations?id=${c.id}`}
                className={cn("block px-5 py-4 hover:bg-slate-50", c.id === selectedId && "bg-brand-50/70")}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{c.messages[0]?.content ?? "(empty)"}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{timeAgo(c.updatedAt)}</span>
                </div>
                <p className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
                  {c._count.messages} messages · {c.locale.toUpperCase()}
                  {c.lead && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <UserCheck className="size-3.5" /> lead: {c.lead.name}
                    </span>
                  )}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      {selected && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <Bot className="size-4 text-brand-700" /> Conversation
            </h2>
            {selected.lead && (
              <Link href={`/admin/leads/${selected.lead.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
                Open request →
              </Link>
            )}
          </div>
          <div className="mt-5 space-y-3">
            {selected.messages.map((m) => {
              const sources = Array.isArray(m.sources) ? (m.sources as { title: string; heading: string }[]) : [];
              return (
                <div key={m.id} className={m.role === "user" ? "flex flex-col items-end" : "flex flex-col items-start"}>
                  <p
                    className={cn(
                      "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2 text-sm",
                      m.role === "user" ? "bg-brand-800 text-mist" : "bg-slate-100 text-ink"
                    )}
                  >
                    {m.content}
                  </p>
                  {m.role === "assistant" && (
                    <p className="mt-1 text-[11px] text-ink-soft">
                      {m.aiStatus === "ok" ? "AI" : m.aiStatus}
                      {sources.length > 0 && ` · sources: ${sources.map((s) => s.heading || s.title).join(", ")}`}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
