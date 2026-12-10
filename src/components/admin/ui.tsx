import { cn } from "@/lib/format";

export const PRIORITY_STYLE: Record<string, string> = {
  URGENT: "bg-red-50 text-red-700 ring-red-200",
  NORMAL: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  LOW: "bg-slate-100 text-slate-600 ring-slate-200",
  SPAM: "bg-zinc-100 text-zinc-500 ring-zinc-200 line-through",
};

export const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-brand-800 text-mist",
  CONTACTED: "bg-amber-100 text-amber-800",
  BOOKED: "bg-emerald-100 text-emerald-800",
  CLOSED: "bg-slate-200 text-slate-600",
};

export function PriorityBadge({ value }: { value: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", PRIORITY_STYLE[value])}>
      {value === "URGENT" && <span className="size-1.5 animate-pulse-dot rounded-full bg-red-500" />}
      {value.charAt(0) + value.slice(1).toLowerCase()}
    </span>
  );
}

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[value])}>
      {value.charAt(0) + value.slice(1).toLowerCase()}
    </span>
  );
}

export const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

export function timeAgo(date: Date, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(13_42_47/0.04)]", className)}>{children}</div>;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="mt-8 space-y-3" aria-busy>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-white" />
      ))}
    </div>
  );
}
