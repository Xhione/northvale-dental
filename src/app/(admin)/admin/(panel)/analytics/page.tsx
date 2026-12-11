import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { requireViewer } from "@/lib/admin";
import { getAnalytics } from "@/lib/analytics";
import { cn } from "@/lib/format";
import { Card, PageHeader, Skeleton } from "@/components/admin/ui";
import { BarList, DailyBars, Legend, SERIES } from "@/components/admin/charts";

export const metadata: Metadata = { title: "Analytics" };

const RANGES = [7, 30, 90] as const;

export default function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  return (
    <>
      <PageHeader title="Analytics" subtitle="Visitors, requests and where they come from. No cookies, no personal data." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const pct = (v: number) => `${(v * 100).toFixed(v > 0 && v < 0.1 ? 1 : 0)}%`;

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return <span className="text-xs text-ink-soft">no data before</span>;
  const change = (now - before) / before;
  const up = change >= 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", up ? "text-emerald-700" : "text-red-600")}>
      {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {up ? "+" : ""}
      {(change * 100).toFixed(0)}% vs previous
    </span>
  );
}

function Stat({ label, value, children }: { label: string; value: string | number; children?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
      <div className="mt-1 min-h-4">{children}</div>
    </Card>
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireViewer();
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r) === sp.range) ?? 30;
  const a = await getAnalytics(days);
  const conversion = a.visitors ? a.requests / a.visitors : 0;
  const prevConversion = a.prevVisitors ? a.prevRequests / a.prevVisitors : 0;
  const booked = a.statuses.BOOKED;

  return (
    <div className="space-y-6">
      {/* filters: one row above the charts */}
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <Link
            key={r}
            href={`/admin/analytics?range=${r}`}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium transition",
              r === days ? "bg-brand-800 text-mist" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink"
            )}
          >
            Last {r} days
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Visitors" value={a.visitors.toLocaleString("en-US")}>
          <Change now={a.visitors} before={a.prevVisitors} />
        </Stat>
        <Stat label="Requests" value={a.requests}>
          <Change now={a.requests} before={a.prevRequests} />
        </Stat>
        <Stat label="Conversion (requests / visitors)" value={pct(conversion)}>
          {prevConversion ? <Change now={conversion} before={prevConversion} /> : null}
        </Stat>
        <Stat label="Booked visits" value={booked}>
          <span className="text-xs text-ink-soft">{a.requests ? pct(booked / a.requests) : "0%"} of requests</span>
        </Stat>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold">Visitors per day</h2>
          <p className="mb-4 text-sm text-ink-soft">{a.pageViews.toLocaleString("en-US")} page views · {pct(a.mobileShare)} on phones</p>
          <DailyBars points={a.points} series={[{ key: "visitors", ...SERIES.visitors }]} />
        </Card>
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">Requests per day</h2>
              <p className="text-sm text-ink-soft">
                {a.fromChat} via AI chat · {a.urgent} urgent
              </p>
            </div>
            <Legend series={[{ key: "form", ...SERIES.form }, { key: "chat", ...SERIES.chat }]} />
          </div>
          <DailyBars points={a.points} series={[{ key: "form", ...SERIES.form }, { key: "chat", ...SERIES.chat }]} />
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="overflow-hidden xl:col-span-3">
          <h2 className="px-5 pt-5 font-semibold">Where visitors come from</h2>
          <p className="px-5 text-sm text-ink-soft">Search engines, social networks or links with utm_source.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-ink-soft">
                <tr>
                  <th className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 font-medium">Source</th>
                  <th className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right font-medium">Visitors</th>
                  <th className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right font-medium">Requests</th>
                  <th className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right font-medium">
                    <span className="sm:hidden">Conv.</span>
                    <span className="hidden sm:inline">Conversion</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {a.sources.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-center text-ink-soft">No visits yet.</td>
                  </tr>
                )}
                {a.sources.slice(0, 8).map((s) => (
                  <tr key={s.key} className="border-t border-line">
                    <td className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 font-medium capitalize">{s.key}</td>
                    <td className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right tabular-nums">{s.visitors}</td>
                    <td className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right tabular-nums">{s.requests}</td>
                    <td className="px-3 py-2.5 first:pl-5 last:pr-5 sm:px-5 text-right tabular-nums">{s.visitors ? pct(s.requests / s.visitors) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5 xl:col-span-2">
          <h2 className="font-semibold">Requests by service</h2>
          <p className="mb-4 text-sm text-ink-soft">What patients ask for most.</p>
          <BarList rows={a.services.slice(0, 8).map((s) => ({ label: s.name, value: s.n }))} />
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-semibold">What happened to the requests</h2>
        <p className="mb-4 text-sm text-ink-soft">Status the front desk set in “Requests”.</p>
        <div className="grid gap-3 sm:grid-cols-4">
          {(
            [
              ["NEW", "Waiting for a call"],
              ["CONTACTED", "Contacted"],
              ["BOOKED", "Visit booked"],
              ["CLOSED", "Closed"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-ink-soft">{label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{a.statuses[key]}</p>
            </div>
          ))}
        </div>
      </Card>

      <p className="flex items-start gap-2 text-xs text-ink-soft">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Visitors are counted without cookies: a visitor id is a one-day hash of the network address and browser, so people
        can&apos;t be tracked across days and no consent banner is needed. Spam requests are excluded.
      </p>
    </div>
  );
}
