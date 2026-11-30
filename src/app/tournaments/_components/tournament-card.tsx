// Public tournament result card. Renders ONLY public directory fields.
// Premium competition card: hierarchy on title, schedule, prize, and status.
// No IDs, contact surface, metrics, or invented artwork.

import Link from "next/link";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import { organizerKindLabel } from "@/features/tournaments/domain/organizer";
import { GameIdentityPanel } from "./game-identity-panel";
import {
  RegistrationIndicator,
  TournamentDates,
  TournamentMetaLine,
  TournamentMoney,
  TournamentStatusBadge,
} from "./tournament-bits";

export function TournamentCard({
  card,
  compact = false,
}: {
  card: PublicTournamentCard;
  compact?: boolean;
}) {
  const headingId = `tournament-${card.slug}-name`;
  return (
    <article
      aria-labelledby={headingId}
      className="group flex h-full min-w-0 flex-col overflow-hidden border border-slate-200 bg-paper transition-colors hover:border-accent-600/40"
    >
      <Link
        href={`/tournaments/${card.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-600"
        tabIndex={-1}
        aria-hidden="true"
      >
        <GameIdentityPanel gameKey={card.game_key} compact={compact} />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 id={headingId} className="min-w-0 text-base font-semibold text-ink-900">
            <Link
              href={`/tournaments/${card.slug}`}
              className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              {card.title}
            </Link>
          </h3>
          <TournamentStatusBadge status={card.status} />
        </div>
        <TournamentMetaLine card={card} />
        <TournamentDates card={card} />
        <TournamentMoney card={card} />
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          <RegistrationIndicator card={card} nowMs={Date.now()} />
          <span className="text-xs text-slate-500">
            by {card.organizer.name}
            <span className="text-slate-400"> · {organizerKindLabel(card.organizer.kind)}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
