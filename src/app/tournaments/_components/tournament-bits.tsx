// Shared tournament presentation bits: status badge, fee/prize lines, and
// the registration availability indicator. Display-only; all values arrive
// as typed card props — nothing invented, nothing fetched here.

import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import { isRegistrationOpen, type TournamentStatus } from "@/features/tournaments/domain/tournament";
import {
  eventStatusLabel,
  formatEntryFeeInr,
  formatPrizePoolInr,
  formatTournamentDateTime,
  gameKeyLabel,
  participationFormatLabel,
  regionCodeLabel,
  timezoneDisplayLabel,
} from "@/features/tournaments/domain/presentation";
import { Badge, type BadgeTone } from "@/components/ui/badge";

const statusTone: Record<TournamentStatus, BadgeTone> = {
  upcoming: "success",
  ongoing: "warning",
  completed: "neutral",
};

export function gameDisplayName(gameKey: string): string {
  return gameKeyLabel(gameKey);
}

export function TournamentStatusBadge({ status }: { status: TournamentStatus | string }) {
  const tone =
    status === "upcoming" || status === "ongoing" || status === "completed"
      ? statusTone[status]
      : "neutral";
  const label =
    status === "upcoming" || status === "ongoing" || status === "completed"
      ? eventStatusLabel(status)
      : status;
  return <Badge tone={tone}>{label}</Badge>;
}

export function TournamentDates({ card }: { card: PublicTournamentCard }) {
  const zoneLabel = timezoneDisplayLabel(card.timezone);
  return (
    <p className="mt-2 text-sm text-slate-700">
      <span className="font-medium text-ink-900">
        {formatTournamentDateTime(card.starts_at, card.timezone)}
      </span>
      <span className="text-slate-400"> — </span>
      <span className="font-medium text-ink-900">
        {formatTournamentDateTime(card.ends_at, card.timezone)}
      </span>
      <span className="mt-0.5 block text-xs text-slate-500">{zoneLabel}</span>
    </p>
  );
}

export function TournamentMoney({ card }: { card: PublicTournamentCard }) {
  return (
    <p className="mt-2 text-sm text-slate-700">
      <span className="font-semibold text-ink-900">{formatEntryFeeInr(card.entry_fee)}</span>
      <span className="text-slate-400"> · </span>
      <span>
        Prize pool{" "}
        <span className="font-semibold text-ink-900">{formatPrizePoolInr(card.prize_pool)}</span>
      </span>
    </p>
  );
}

export function TournamentMetaLine({ card }: { card: PublicTournamentCard }) {
  return (
    <p className="mt-1 text-sm text-slate-600">
      {gameDisplayName(card.game_key)} · {regionCodeLabel(card.region_code)} ·{" "}
      {participationFormatLabel(card.format)}
    </p>
  );
}

export function RegistrationIndicator({
  card,
  nowMs,
}: {
  card: PublicTournamentCard;
  nowMs: number;
}) {
  const open = isRegistrationOpen({
    lifecycle: card.lifecycle,
    status: card.status,
    registrationClosesAtMs:
      card.registration_closes_at === null ? null : Date.parse(card.registration_closes_at),
    nowMs,
  });
  if (card.registration_url === null) {
    return <Badge tone="info">Registration details inside</Badge>;
  }
  return open ? (
    <Badge tone="success">Registration open</Badge>
  ) : (
    <Badge tone="neutral">Registration closed</Badge>
  );
}
