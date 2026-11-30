// Public tournament detail — competition landing presentation.
// Renders ONLY public detail fields. External registration handoff only.
// Uses UI-01B presentation helpers for money, dates, regions and format.

import type { PublicTournamentDetail } from "@/features/tournaments/domain/public-card";
import { organizerTrustNote } from "@/features/tournaments/domain/organizer";
import { EXTERNAL_HANDOFF_NOTE } from "@/features/tournaments/domain/registration";
import { isRegistrationOpen } from "@/features/tournaments/domain/tournament";
import {
  formatEntryFeeInr,
  formatPrizePoolInr,
  formatTournamentDateTime,
  gameKeyLongLabel,
  participationFormatLabel,
  regionCodeLabel,
  timezoneDisplayLabel,
} from "@/features/tournaments/domain/presentation";
import { OrganizerCard } from "./organizer-card";
import { TournamentStatusBadge } from "./tournament-bits";

function eligibilityRegions(codes: string[]): string {
  return codes.map((code) => regionCodeLabel(code)).join(", ");
}

export function TournamentDetail({
  card,
  nowMs = Date.now(),
}: {
  card: PublicTournamentDetail;
  nowMs?: number;
}) {
  const zoneLabel = timezoneDisplayLabel(card.timezone);
  const registrationOpen = isRegistrationOpen({
    lifecycle: card.lifecycle,
    status: card.status,
    registrationClosesAtMs:
      card.registration_closes_at === null ? null : Date.parse(card.registration_closes_at),
    nowMs,
  });

  return (
    <div className="min-w-0">
      <div className="overflow-hidden bg-arena-950 text-white">
        <div className="border-b-2 border-accent-600 px-4 py-8 sm:px-6">
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
            <span className="text-accent-300">{gameKeyLongLabel(card.game_key)}</span>
            <TournamentStatusBadge status={card.status} />
          </p>
          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
            {card.title}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {regionCodeLabel(card.region_code)} · {participationFormatLabel(card.format)}
            <span className="text-slate-500"> · Hosted by {card.organizer.name}</span>
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-4 border border-slate-200 bg-paper p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
            Prize pool
          </dt>
          <dd className="mt-1 text-lg font-semibold text-ink-900">
            {formatPrizePoolInr(card.prize_pool)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
            Entry fee
          </dt>
          <dd className="mt-1 text-lg font-semibold text-ink-900">
            {formatEntryFeeInr(card.entry_fee)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
            Starts
          </dt>
          <dd className="mt-1 text-sm font-medium text-ink-900">
            {formatTournamentDateTime(card.starts_at, card.timezone)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">Ends</dt>
          <dd className="mt-1 text-sm font-medium text-ink-900">
            {formatTournamentDateTime(card.ends_at, card.timezone)}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
            Time zone
          </dt>
          <dd className="mt-1 text-sm font-medium text-ink-900">{zoneLabel}</dd>
        </div>
      </dl>

      {card.description !== null && card.description.trim() !== "" ? (
        <section aria-labelledby="tournament-about-heading" className="mt-8">
          <h2
            id="tournament-about-heading"
            className="font-display text-lg font-extrabold tracking-tight uppercase"
          >
            About this competition
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed whitespace-pre-line text-slate-700">
            {card.description}
          </p>
        </section>
      ) : null}

      <section aria-labelledby="tournament-eligibility-heading" className="mt-8">
        <h2
          id="tournament-eligibility-heading"
          className="font-display text-lg font-extrabold tracking-tight uppercase"
        >
          Eligibility & format
        </h2>
        {card.eligibility === null ? (
          <p className="mt-3 text-sm text-slate-600">
            No eligibility requirements published. Confirm details with the organiser before
            registering.
          </p>
        ) : (
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Format: {participationFormatLabel(card.format)}.</li>
            {card.eligibility.min_team_size !== null || card.eligibility.max_team_size !== null ? (
              <li>
                Squad size: {card.eligibility.min_team_size ?? "…"}–
                {card.eligibility.max_team_size ?? "…"} players.
              </li>
            ) : null}
            {card.eligibility.region_codes.length > 0 ? (
              <li>Regions: {eligibilityRegions(card.eligibility.region_codes)}.</li>
            ) : null}
            {card.eligibility.min_age !== null ? (
              <li>Minimum age: {card.eligibility.min_age}.</li>
            ) : null}
            {card.eligibility.note !== null && card.eligibility.note.trim() !== "" ? (
              <li>{card.eligibility.note}</li>
            ) : null}
          </ul>
        )}
      </section>

      <section aria-labelledby="tournament-register-heading" className="mt-8">
        <h2
          id="tournament-register-heading"
          className="font-display text-lg font-extrabold tracking-tight uppercase"
        >
          Registration
        </h2>
        {card.registration_url !== null ? (
          <div className="mt-3 border border-slate-200 bg-steel-100/60 p-4 sm:p-5">
            {registrationOpen ? (
              <>
                <a
                  href={card.registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center bg-accent-600 px-5 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
                >
                  Register on the organiser&apos;s site
                </a>
                <p className="mt-3 max-w-2xl text-sm text-slate-600">{EXTERNAL_HANDOFF_NOTE}</p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-ink-900">Registration is closed</p>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">
                  This listing is no longer accepting registrations through the published link.
                  Registration happens outside FRAGIX — we never collect entry fees or payments.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="mt-3 border border-slate-200 bg-steel-100/60 p-4 sm:p-5">
            <p className="text-sm text-slate-700">
              {card.contact_instructions !== null && card.contact_instructions.trim() !== ""
                ? card.contact_instructions
                : "Registration details are not published yet. Check back or contact the organiser."}
            </p>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Registration happens outside FRAGIX — we never collect entry fees or payments.
            </p>
          </div>
        )}
      </section>

      <div className="mt-8">
        <OrganizerCard organizer={card.organizer} />
      </div>

      <section aria-labelledby="tournament-trust-heading" className="mt-8">
        <h2
          id="tournament-trust-heading"
          className="font-display text-lg font-extrabold tracking-tight uppercase"
        >
          Trust & reporting
        </h2>
        <p className="mt-3 max-w-2xl text-sm text-slate-600">
          {organizerTrustNote(card.organizer.verified)}
        </p>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Tournament moderation and reporting arrive with a later decision — suspicious listings
          cannot be reported in-product yet, and no listing here implies FRAGIX endorsement.
        </p>
      </section>
    </div>
  );
}
