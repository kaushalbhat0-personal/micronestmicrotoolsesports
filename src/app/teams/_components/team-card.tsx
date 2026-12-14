// Public team result card — Competitive Arena directory card (P23-A).
// Renders ONLY public directory fields. Levels are always self-reported.

import Link from "next/link";
import type { PublicTeamCard } from "@/features/teams/domain/team-directory";
import { SELF_REPORTED_LEVEL_NOTE } from "@/features/teams/domain/levels";
import { cn } from "@/lib/cn";
import { getGameByKey } from "@/lib/game-catalog/catalog";

function gameDisplayName(gameKey: string): string {
  return getGameByKey(gameKey)?.shortName ?? gameKey;
}

export function TeamAvatar({
  name,
  className,
}: {
  name: string;
  className?: string | undefined;
}) {
  // P1 has no team logo column and invents no imagery: initial-letter mark only.
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-16 w-16 shrink-0 items-center justify-center bg-arena-950 text-2xl font-bold text-white",
        className,
      )}
    >
      {initial}
    </span>
  );
}

export function TeamCard({ card }: { card: PublicTeamCard }) {
  const headingId = `team-${card.slug}-name`;
  return (
    <article
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col border border-slate-deep/20 bg-paper"
    >
      <div className="border-b-2 border-accent-600 bg-arena-950 px-4 py-2">
        <p className="truncate text-[11px] font-bold tracking-[0.16em] text-slate-200 uppercase">
          {gameDisplayName(card.game_key)}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 gap-4 p-4 sm:p-5">
        <TeamAvatar name={card.name} />
        <div className="min-w-0 flex-1">
          <h3
            id={headingId}
            className="font-display truncate text-lg font-extrabold tracking-tight uppercase"
          >
            <Link
              href={`/teams/${card.slug}`}
              className="rounded-none underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              {card.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate font-mono text-sm text-ink-600">
            @{card.slug} · {card.region_code}
          </p>
          <ul aria-label="Team details" className="mt-3 flex flex-wrap gap-1.5">
            <li
              className="inline-flex min-h-[24px] items-center border border-slate-deep/25 bg-steel-100 px-2 py-0.5 text-xs font-semibold text-steel-ink"
              title={SELF_REPORTED_LEVEL_NOTE}
            >
              {card.current_level} (self-reported)
            </li>
            <li
              className="inline-flex min-h-[24px] items-center border border-slate-deep/25 bg-steel-100 px-2 py-0.5 text-xs font-semibold text-steel-ink"
              title={SELF_REPORTED_LEVEL_NOTE}
            >
              Target {card.target_level}
            </li>
            <li
              className={
                card.recruiting
                  ? "inline-flex min-h-[24px] items-center border border-accent-600 px-2 py-0.5 text-xs font-semibold text-accent-600"
                  : "inline-flex min-h-[24px] items-center border border-slate-deep/25 px-2 py-0.5 text-xs text-ink-600"
              }
            >
              {card.recruiting ? "Recruiting" : "Not recruiting"}
            </li>
            <li className="inline-flex min-h-[24px] items-center border border-slate-deep/25 px-2 py-0.5 text-xs text-ink-600">
              {card.member_count} {card.member_count === 1 ? "member" : "members"}
            </li>
          </ul>
          {card.recruiting ? (
            <p className="mt-2 text-xs leading-relaxed text-ink-600">
              Recruiting — this team has indicated it is open to new players. Membership is not
              automatic.
            </p>
          ) : null}
          <Link
            href={`/teams/${card.slug}`}
            aria-label={`View team ${card.name} (@${card.slug})`}
            className="mt-3 inline-flex min-h-[44px] items-center text-sm font-bold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
          >
            View team
            <span aria-hidden="true" className="ml-1">
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
