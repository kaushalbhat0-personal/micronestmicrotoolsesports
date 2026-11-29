import type { RateMetric } from "@/server/admin/growth-intelligence";
import { formatRate } from "@/server/admin/growth-math";

export function RateMetricCard({
  label,
  definition,
  metric,
}: {
  label: string;
  definition: string;
  metric: RateMetric;
}) {
  const count =
    metric.count === null
      ? "—"
      : new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(metric.count);

  return (
    <div className="rounded-none border border-white/10 bg-arena-900 p-4">
      <p className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase">{label}</p>
      <p className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white tabular-nums">
        {count}
        <span className="ml-2 text-lg font-bold text-slate-400">{formatRate(metric.rate)}</span>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">{definition}</p>
      {metric.error ? (
        <p className="mt-2 text-xs text-accent-300" role="status">
          {metric.error}
        </p>
      ) : null}
    </div>
  );
}
