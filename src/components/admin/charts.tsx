import { cn } from "@/lib/format";

// Small server-rendered charts for the admin analytics page (no chart library).
// Colors: blue = website form, orange = AI chat (validated for color-blind separation);
// identity never relies on color alone: legend + hover tooltip + a table view.

export const SERIES = {
  visitors: { label: "Visitors", color: "#1668dc" },
  form: { label: "Website form", color: "#1668dc" },
  chat: { label: "AI chat", color: "#e0861a" },
} as const;

type Series = { key: string; label: string; color: string };

const fmtDay = (iso: string, long = false) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", long ? { weekday: "short", month: "short", day: "numeric" } : { month: "short", day: "numeric" });

// Rounded-up axis maximum whose half is a whole number too (e.g. 73 -> 80, 7 -> 8).
const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v)) / 2;
  const max = Math.ceil(v / step) * step;
  return max % 2 ? max + step : max;
};

export function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-4 text-sm text-ink-soft">
      {series.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
          {s.label}
        </span>
      ))}
    </div>
  );
}

// Vertical bars per day; several series are stacked with a 2px gap between segments.
export function DailyBars({
  points, series, height = 180,
}: {
  points: ({ day: string } & Record<string, number | string>)[]; series: Series[]; height?: number;
}) {
  const totals = points.map((p) => series.reduce((a, s) => a + Number(p[s.key] ?? 0), 0));
  const max = niceMax(Math.max(1, ...totals));
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <figure>
      <div className="relative flex gap-2" style={{ height }}>
        {/* y axis: 0, half, max */}
        <div className="flex w-8 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-ink-soft">
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className={cn("border-t", i === 2 ? "border-slate-300" : "border-dashed border-slate-200")} />
            ))}
          </div>
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {points.map((p, i) => (
              <div key={p.day} className="group relative flex h-full flex-1 flex-col justify-end" tabIndex={0} aria-label={`${fmtDay(p.day, true)}: ${series.map((s) => `${s.label} ${p[s.key]}`).join(", ")}`}>
                <div className="absolute inset-0 rounded-sm group-hover:bg-slate-100/70 group-focus:bg-slate-100/70" aria-hidden />
                <div className="relative flex flex-col-reverse gap-[2px]" style={{ height: `${(totals[i] / max) * 100}%` }}>
                  {series.map((s, si) => {
                    const v = Number(p[s.key] ?? 0);
                    if (!v) return null;
                    const top = series.slice(si + 1).every((n) => !Number(p[n.key] ?? 0));
                    return (
                      <div
                        key={s.key}
                        className={cn("w-full min-h-[2px]", top && "rounded-t-[4px]")}
                        style={{ flexGrow: v, flexBasis: 0, background: s.color }}
                      />
                    );
                  })}
                </div>
                {/* tooltip */}
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-lg group-hover:block group-focus:block">
                  <p className="font-semibold">{fmtDay(p.day, true)}</p>
                  {series.map((s) => (
                    <p key={s.key} className="mt-0.5 flex items-center gap-2">
                      <span className="size-2 rounded-sm" style={{ background: s.color }} />
                      {s.label}: <span className="font-semibold tabular-nums">{p[s.key]}</span>
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-10 mt-2 flex gap-[2px] text-[11px] text-ink-soft">
        {points.map((p, i) => (
          <span key={p.day} className="flex-1 overflow-visible whitespace-nowrap">
            {i % labelEvery === 0 ? fmtDay(p.day) : ""}
          </span>
        ))}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink-soft hover:text-ink">Show as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-ink-soft">
              <tr>
                <th className="px-3 py-2 font-medium">Day</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-right font-medium">{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.day} className="border-t border-line">
                  <td className="px-3 py-1.5">{fmtDay(p.day, true)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-right tabular-nums">{p[s.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

// Horizontal bars with the value written next to each bar (single series, one hue).
export function BarList({ rows, color = "#1668dc" }: { rows: { label: string; value: number; note?: string }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="py-6 text-center text-sm text-ink-soft">No data yet.</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-ink">{r.label}</span>
          <span className="h-2.5 rounded-full bg-slate-100">
            <span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color, minWidth: r.value ? 4 : 0 }} />
          </span>
          <span className="w-16 text-right tabular-nums text-ink">
            {r.value}
            {r.note && <span className="ml-1 text-xs text-ink-soft">{r.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
