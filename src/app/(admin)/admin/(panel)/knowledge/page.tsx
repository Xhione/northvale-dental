import type { Metadata } from "next";
import { Suspense } from "react";
import { FileText, Lock, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { deleteKnowledge } from "../../actions";
import { Card, PageHeader, Skeleton, timeAgo } from "@/components/admin/ui";
import { UploadForm, TestBot } from "@/components/admin/knowledge-forms";

export const metadata: Metadata = { title: "Knowledge base" };

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        title="Knowledge base"
        subtitle="Everything the AI assistant knows. Upload a PDF or paste your FAQ and the chat uses it in seconds."
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <UploadForm />
          <TestBot />
        </div>
        <Suspense fallback={<Skeleton rows={4} />}>
          <DocList />
        </Suspense>
      </div>
    </>
  );
}

async function DocList() {
  await requireViewer();
  const docs = await db.knowledgeDoc.findMany({
    orderBy: [{ isBuiltIn: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { chunks: true } }, chunks: { orderBy: { position: "asc" }, take: 3, select: { heading: true } } },
  });

  return (
    <Card>
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-semibold">Documents ({docs.length})</h2>
      </div>
      <ul className="divide-y divide-line">
        {docs.map((d) => (
          <li key={d.id} className="flex items-start gap-4 px-5 py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <FileText className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{d.title}</p>
              <p className="mt-0.5 text-xs text-ink-soft">
                {d.kind.toUpperCase()} · {d._count.chunks} {d._count.chunks === 1 ? "passage" : "passages"} · {(d.sizeBytes / 1024).toFixed(1)} KB · {timeAgo(d.createdAt)}
              </p>
              <p className="mt-1.5 line-clamp-1 text-sm text-ink-soft">{d.chunks.map((c) => c.heading).filter(Boolean).join(" · ")}</p>
            </div>
            {d.isBuiltIn ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-ink-soft" title="Built-in document">
                <Lock className="size-3" /> Built-in
              </span>
            ) : (
              <form action={deleteKnowledge}>
                <input type="hidden" name="id" value={d.id} />
                <button className="rounded-lg p-2 text-ink-soft hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${d.title}`}>
                  <Trash2 className="size-4" />
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
