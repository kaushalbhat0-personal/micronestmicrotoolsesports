import type { FunnelStage } from "@/server/admin/growth-intelligence";
import { formatRate } from "@/server/admin/growth-math";

export function GrowthFunnel({ stages }: { stages: ReadonlyArray<FunnelStage> }) {
  const max = Math.max(
    1,
    ...stages.filter((s) => s.available && s.count !== null).map((s) => s.count ?? 0),
  );

  return (
    <ol className="space-y-3" aria-label="Player activation funnel">
      {stages.map((stage, index) => {
        const width =
          stage.available && stage.count !== null
            ? Math.max(8, Math.round((stage.count / max) * 100))
            : 0;
        return (
          <li
            key={stage.id}
            className="rounded-none border border-white/10 bg-arena-900 p-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-white">
                <span className="mr-2 text-slate-500">{index + 1}.</span>
                {stage.label}
              </p>
              <p className="font-display text-xl font-extrabold tabular-nums text-white">
                {stage.available && stage.count !== null
                  ? new Intl.NumberFormat("en").format(stage.count)
                  : "—"}
              </p>
            </div>
            <p className="mt-1 text-xs text-slate-400">{stage.definition}</p>
            {!stage.available ? (
              <p className="mt-2 text-xs text-accent-300" role="status">
                Unavailable
                {stage.unavailableReason ? `: ${stage.unavailableReason}` : ""}
              </p>
            ) : (
              <>
                <div
                  className="mt-3 h-2 w-full bg-arena-950"
                  role="img"
                  aria-label={
                    stage.count === null
                      ? `${stage.label}: no value`
                      : `${stage.label}: ${stage.count} players`
                  }
                >
                  <div
                    className="h-2 bg-accent-600 motion-reduce:transition-none"
                    style={{ width: `${width}%` }}
                  />
                </div>
                {index > 0 ? (
                  <p className="mt-2 text-xs text-slate-400">
                    Conversion from previous measurable stage:{" "}
                    <span className="font-semibold text-slate-200">
                      {formatRate(stage.conversionFromPrevious)}
                    </span>
                  </p>
                ) : null}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
