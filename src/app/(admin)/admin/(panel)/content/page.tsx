import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/admin";
import { cn } from "@/lib/format";
import { PageHeader, Skeleton } from "@/components/admin/ui";
import { DoctorList, PlanList, ResetContentButton, ServiceList } from "@/components/admin/content-forms";

export const metadata: Metadata = { title: "Website content" };

const TABS = [
  { id: "services", label: "Services & prices", anchor: "services" },
  { id: "pricing", label: "Pricing plans", anchor: "pricing" },
  { id: "team", label: "Doctors", anchor: "team" },
] as const;

export default function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <>
      <PageHeader title="Website content" subtitle="Edit services, prices and doctors. Changes appear on the website right away, in both languages.">
        <ResetContentButton />
      </PageHeader>
      <Suspense fallback={<Skeleton rows={5} />}>
        <ContentEditor searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ContentEditor({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireViewer();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab) ?? TABS[0];
  const order = [{ position: "asc" as const }, { id: "asc" as const }];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/content?tab=${t.id}`}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium transition",
              t.id === tab.id ? "bg-brand-800 text-mist" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink"
            )}
          >
            {t.label}
          </Link>
        ))}
        <a href={`/en#${tab.anchor}`} target="_blank" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
          See it on the website <ExternalLink className="size-3.5" />
        </a>
      </div>

      {viewer.role === "DEMO" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Demo mode: your edits really change the public demo site. The original content is restored automatically every night.
        </p>
      )}

      {tab.id === "services" && <ServiceList items={await db.service.findMany({ orderBy: order })} />}
      {tab.id === "pricing" && <PlanList items={await db.pricingPlan.findMany({ orderBy: order })} />}
      {tab.id === "team" && <DoctorList items={await db.doctor.findMany({ orderBy: order })} />}
    </div>
  );
}
