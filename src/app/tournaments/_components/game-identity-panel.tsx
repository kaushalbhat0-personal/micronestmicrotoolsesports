// Reusable game-identity fallback when a tournament has no artwork.
// Brand tokens only — never invent tournament-specific imagery.

import { cn } from "@/lib/cn";
import { gameKeyLabel, gameKeyLongLabel } from "@/features/tournaments/domain/presentation";

export function GameIdentityPanel({
  gameKey,
  className,
  compact = false,
}: {
  gameKey: string;
  className?: string;
  compact?: boolean;
}) {
  const short = gameKeyLabel(gameKey);
  const long = gameKeyLongLabel(gameKey);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden bg-arena-950 text-white",
        compact ? "min-h-[88px]" : "min-h-[140px] sm:min-h-[168px]",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,color-mix(in_srgb,var(--color-accent-600)_28%,transparent),transparent_55%),radial-gradient(circle_at_85%_70%,color-mix(in_srgb,var(--color-accent-400)_16%,transparent),transparent_50%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-accent-600" />
      <div className={cn("relative flex h-full flex-col justify-end", compact ? "p-3" : "p-4 sm:p-5")}>
        <p className="text-[10px] font-bold tracking-[0.18em] text-accent-300 uppercase">Competition</p>
        <p className="font-display mt-1 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          {short}
        </p>
        {!compact ? (
          <p className="mt-1 max-w-[18rem] text-xs leading-relaxed text-silver-100/80">{long}</p>
        ) : null}
      </div>
    </div>
  );
}
