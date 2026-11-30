"use client";

import { useActionState } from "react";
import type {
  SubmittedTournamentQueueItem,
  TournamentModerationDecisionRow,
} from "@/features/tournaments/domain/moderation";
import { tournamentLifecycleLabel } from "@/features/tournaments/domain/moderation";
import {
  decideTournamentModerationAction,
  type TournamentModerationActionState,
} from "../actions";

const initial: TournamentModerationActionState = { ok: false, message: "" };

const fieldClass =
  "mt-1 min-h-[44px] w-full rounded-none border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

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

  return (
    <article
      className="rounded-none border border-white/10 bg-arena-900 p-5 text-white"
      aria-labelledby={`tm-review-${item.id}`}
    >
      <h2
        id={`tm-review-${item.id}`}
        className="font-display text-lg font-extrabold tracking-tight uppercase"
      >
        {item.title}
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        @{item.slug} · {tournamentLifecycleLabel(item.lifecycle)} · submission v
        {item.submissionVersion}
      </p>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Organiser</dt>
          <dd className="text-slate-200">
            {item.organizerName}
            {item.organizerSlug ? ` (@${item.organizerSlug})` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Updated</dt>
          <dd className="text-slate-200">
            {item.updatedAt ? new Date(item.updatedAt).toLocaleString() : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Schedule</dt>
          <dd className="text-slate-200">
            {item.startsAt ? new Date(item.startsAt).toLocaleString() : "—"} →{" "}
            {item.endsAt ? new Date(item.endsAt).toLocaleString() : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">
            External registration
          </dt>
          <dd className="break-all text-slate-200">
            {item.registrationUrl ? (
              <a
                href={item.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                {item.registrationUrl}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-slate-400">
        Organiser verification is separate from tournament approval. Approving a listing does not
        change organiser trust state. Self-approval of your own organiser’s tournaments is blocked.
      </p>

      <form action={formAction} className="mt-5 space-y-3 rounded-none border border-white/10 p-3">
        <input type="hidden" name="tournament_id" value={item.id} />
        <label className="block text-sm text-slate-300">
          Decision reason (required, 5–500 characters)
          <textarea
            name="reason"
            required
            minLength={5}
            maxLength={500}
            rows={3}
            className={`${fieldClass} min-h-[88px]`}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            name="decision"
            value="publish"
            disabled={pending}
            className="inline-flex min-h-[44px] items-center border border-emerald-500/40 bg-emerald-600/20 px-4 text-sm font-bold uppercase hover:bg-emerald-600/30 disabled:opacity-60"
          >
            {pending ? "Working…" : "Approve / publish"}
          </button>
          <button
            type="submit"
            name="decision"
            value="return_to_draft"
            disabled={pending}
            className="inline-flex min-h-[44px] items-center border border-amber-500/40 bg-amber-600/20 px-4 text-sm font-bold uppercase hover:bg-amber-600/30 disabled:opacity-60"
          >
            {pending ? "Working…" : "Return to draft"}
          </button>
        </div>
        {state.message !== "" ? (
          <p
            role={state.ok ? "status" : "alert"}
            className={`text-sm ${state.ok ? "text-emerald-300" : "text-amber-300"}`}
          >
            {state.message}
          </p>
        ) : null}
      </form>

      {decisions.length > 0 ? (
        <div className="mt-5">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            Decision history
          </h3>
          <ul className="mt-2 space-y-2 text-sm text-slate-300">
            {decisions.map((d) => (
              <li key={d.id} className="border-t border-white/10 pt-2">
                <p>
                  <span className="font-semibold text-white">{d.decision}</span> · {d.fromLifecycle}{" "}
                  → {d.toLifecycle}
                </p>
                <p className="text-xs text-slate-400">
                  {d.createdAt ? new Date(d.createdAt).toLocaleString() : ""}
                </p>
                {d.reason ? <p className="mt-1 text-slate-300">{d.reason}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
