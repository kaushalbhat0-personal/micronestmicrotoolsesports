"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Badge, Button, Textarea } from "@/components/ui";
import type {
  SubmittedTournamentQueueItem,
  TournamentModerationDecisionRow,
} from "@/features/tournaments/domain/moderation";
import {
  formatEntryFeeInr,
  formatPrizePoolInr,
  formatTournamentDateTimeLine,
  gameKeyLabel,
  moderationDecisionLabel,
  moderationDecisionLabelOrFallback,
  participationFormatLabel,
  regionCodeLabel,
  tournamentStatusLabel,
} from "@/features/tournaments/domain/presentation";
import type { ParticipationFormat } from "@/features/tournaments/domain/tournament";
import {
  decideTournamentModerationAction,
  type TournamentModerationActionState,
} from "../actions";

const initial: TournamentModerationActionState = { ok: false, message: "" };

function asFormat(value: string): ParticipationFormat | null {
  if (value === "team" || value === "individual" || value === "both") {
    return value;
  }
  return null;
}

function moneyAmount(
  amountMinor: number | null,
  currency: string | null,
): { amountMinor: number; currency: string } | null {
  if (amountMinor === null) {
    return null;
  }
  return { amountMinor, currency: currency ?? "INR" };
}

function ReviewSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border border-white/10 bg-arena-950/60 p-4">
      <h3 id={id} className="text-[11px] font-bold tracking-[0.14em] text-accent-300 uppercase">
        {title}
      </h3>
      <div className="mt-3 space-y-2 text-sm text-slate-200">{children}</div>
    </section>
  );
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="min-w-0 text-slate-200">{children}</dd>
    </div>
  );
}

export function TournamentReviewCard({
  item,
  decisions,
}: {
  item: SubmittedTournamentQueueItem;
  decisions: TournamentModerationDecisionRow[];
}) {
  const [state, formAction, pending] = useActionState(
    decideTournamentModerationAction,
    initial,
  );
  const [confirmPublish, setConfirmPublish] = useState(false);
  const format = asFormat(item.format);

  return (
    <article
      className="rounded-none border border-white/10 bg-arena-900 p-5 text-white"
      aria-labelledby={`tm-review-${item.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.14em] text-slate-500 uppercase">
            Pending review
          </p>
          <h2
            id={`tm-review-${item.id}`}
            className="font-display mt-1 text-lg font-extrabold tracking-tight uppercase"
          >
            {item.title}
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <Badge tone="info" className="normal-case tracking-normal">
              {tournamentStatusLabel(item.lifecycle)}
            </Badge>
            <span className="font-mono text-slate-500">/tournaments/{item.slug}</span>
            <span aria-hidden="true">·</span>
            <span>Submission {item.submissionVersion}</span>
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <ReviewSection id={`overview-${item.id}`} title="1. Tournament overview">
          <dl className="grid gap-3">
            <MetaRow label="Title">{item.title}</MetaRow>
            <MetaRow label="Public URL">
              <span className="font-mono text-slate-300">/tournaments/{item.slug}</span>
            </MetaRow>
            <MetaRow label="Game">{gameKeyLabel(item.gameKey)}</MetaRow>
            <MetaRow label="Region">
              {item.regionCode ? regionCodeLabel(item.regionCode) : "—"}
            </MetaRow>
            <MetaRow label="Format">
              {format ? participationFormatLabel(format) : item.format || "—"}
            </MetaRow>
          </dl>
        </ReviewSection>

        <ReviewSection id={`organiser-${item.id}`} title="2. Organiser information">
          <dl className="grid gap-3">
            <MetaRow label="Organiser">{item.organizerName}</MetaRow>
            <MetaRow label="Organiser URL">
              {item.organizerSlug ? (
                <span className="font-mono text-slate-300">/organizers/{item.organizerSlug}</span>
              ) : (
                "—"
              )}
            </MetaRow>
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            Organiser verification is separate from tournament approval. Approving this listing does
            not change organiser trust.
          </p>
        </ReviewSection>

        <ReviewSection id={`schedule-${item.id}`} title="3. Schedule and format">
          <dl className="grid gap-3">
            <MetaRow label="Starts">
              {item.startsAt
                ? formatTournamentDateTimeLine(item.startsAt, item.timezone)
                : "—"}
            </MetaRow>
            <MetaRow label="Ends">
              {item.endsAt ? formatTournamentDateTimeLine(item.endsAt, item.timezone) : "—"}
            </MetaRow>
            <MetaRow label="Submitted">
              {item.updatedAt ? formatTournamentDateTimeLine(item.updatedAt, item.timezone) : "—"}
            </MetaRow>
          </dl>
        </ReviewSection>

        <ReviewSection id={`prize-${item.id}`} title="4. Prize and entry">
          <dl className="grid gap-3">
            <MetaRow label="Entry fee">
              {formatEntryFeeInr(moneyAmount(item.entryFeeMinor, item.currency))}
            </MetaRow>
            <MetaRow label="Prize pool">
              {formatPrizePoolInr(moneyAmount(item.prizePoolMinor, item.currency))}
            </MetaRow>
          </dl>
        </ReviewSection>

        <ReviewSection id={`registration-${item.id}`} title="5. Registration details">
          <dl className="grid gap-3">
            <MetaRow label="Registration link">
              {item.registrationUrl ? (
                <a
                  href={item.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-accent-300 underline underline-offset-2"
                >
                  {item.registrationUrl}
                </a>
              ) : (
                "—"
              )}
            </MetaRow>
            <MetaRow label="Contact notes">
              {item.contactInstructions?.trim() ? item.contactInstructions : "—"}
            </MetaRow>
          </dl>
        </ReviewSection>

        <ReviewSection id={`eligibility-${item.id}`} title="6. Eligibility and description">
          <p className="whitespace-pre-wrap text-slate-300">
            {item.description?.trim() ? item.description : "No description provided."}
          </p>
        </ReviewSection>

        <ReviewSection id={`decision-${item.id}`} title="7. Review decision">
          <p className="text-xs text-slate-400">
            Self-approval of your own organiser’s tournaments is blocked in the database. A reason is
            required for every decision.
          </p>

          <form action={formAction} className="mt-4 space-y-3">
            <input type="hidden" name="tournament_id" value={item.id} />
            <label className="block text-sm text-slate-300">
              Decision reason <span className="text-red-400">*</span>
              <Textarea
                name="reason"
                required
                minLength={5}
                maxLength={500}
                rows={3}
                className="mt-1 border-white/15 bg-arena-950 text-white placeholder:text-slate-500"
                placeholder="Explain the decision for the organiser (5–500 characters)."
              />
            </label>

            {!confirmPublish ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  disabled={pending}
                  onClick={() => setConfirmPublish(true)}
                >
                  Approve tournament
                </Button>
                <Button
                  type="submit"
                  name="decision"
                  value="return_to_draft"
                  variant="secondary"
                  disabled={pending}
                  className="border-amber-500/40 bg-amber-500/10 text-amber-50 hover:bg-amber-500/20"
                >
                  {pending ? "Working…" : "Return for changes"}
                </Button>
              </div>
            ) : (
              <div
                role="group"
                aria-label="Confirm publish"
                className="border border-emerald-500/40 bg-emerald-500/10 p-3"
              >
                <p className="text-sm text-emerald-50">
                  Publish this listing to public discovery? Players will be able to find it
                  immediately.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    name="decision"
                    value="publish"
                    variant="primary"
                    disabled={pending}
                  >
                    {pending ? "Publishing…" : "Confirm approve and publish"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => setConfirmPublish(false)}
                    className="text-slate-200"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {state.message !== "" ? (
              <p
                role={state.ok ? "status" : "alert"}
                className={`text-sm ${state.ok ? "text-emerald-300" : "text-amber-300"}`}
              >
                {state.message}
              </p>
            ) : null}
          </form>
        </ReviewSection>
      </div>

      {decisions.length > 0 ? (
        <div className="mt-5 border-t border-white/10 pt-4">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            Decision history
          </h3>
          <ul className="mt-2 space-y-3 text-sm text-slate-300">
            {decisions.map((d) => (
              <li key={d.id} className="border border-white/10 bg-arena-950/50 p-3">
                <p>
                  <span className="font-semibold text-white">
                    {moderationDecisionLabelOrFallback(d.decision)}
                  </span>
                  <span className="text-slate-500">
                    {" "}
                    · {tournamentStatusLabelSafe(d.fromLifecycle)} →{" "}
                    {tournamentStatusLabelSafe(d.toLifecycle)}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {d.createdAt
                    ? formatTournamentDateTimeLine(d.createdAt, item.timezone)
                    : "Date unavailable"}
                  {d.reviewerId ? " · Reviewed by Super Admin" : ""}
                </p>
                {d.reason ? <p className="mt-2 text-slate-300">{d.reason}</p> : null}
              </li>
            ))}
          </ul>
          <p className="sr-only">
            Approve label reference: {moderationDecisionLabel("publish")}
          </p>
        </div>
      ) : null}
    </article>
  );
}

function tournamentStatusLabelSafe(lifecycle: string): string {
  if (
    lifecycle === "draft" ||
    lifecycle === "submitted" ||
    lifecycle === "published" ||
    lifecycle === "unpublished" ||
    lifecycle === "archived"
  ) {
    return tournamentStatusLabel(lifecycle);
  }
  return "Status update";
}
