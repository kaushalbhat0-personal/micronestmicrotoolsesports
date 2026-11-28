import type { MetricResult } from "@/server/admin/overview";

export function MetricCard({
  label,
  definition,
  metric,
  href,
}: {
  label: string;
  definition: string;
  metric: MetricResult;
  href?: string | undefined;
}) {
  const value =
    metric.count === null
      ? "—"
      : new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(metric.count);

  const body = (
    <>
      <p className="text-[11px] font-bold tracking-[0.18em] text-slate-400 uppercase">{label}</p>
      <p className="font-display mt-2 text-3xl font-extrabold tracking-tight text-white tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">{definition}</p>
      {metric.error ? (
        <p className="mt-2 text-xs text-accent-300" role="status">
          {metric.error}
        </p>
      ) : null}
    </>
  );

  const className =
    "block rounded-none border border-white/10 bg-arena-900 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  if (href) {
    return (
      <a href={href} className={className}>
        {body}
      </a>
    );
  }

  return <div className={className}>{body}</div>;
}
