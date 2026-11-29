"use client";

import { useActionState } from "react";
import type {
  OrganizerVerificationDecisionRow,
  OrganizerVerificationQueueItem,
} from "@/features/organizers/domain/verification";
import { verificationUxLabel } from "@/features/organizers/domain/verification";
import {
  decideOrganizerVerificationAction,
  type OrganizerVerificationActionState,
} from "../actions";

const initial: OrganizerVerificationActionState = { ok: false, message: "" };

const fieldClass =
  "mt-1 min-h-[44px] w-full rounded-none border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function VerificationReviewCard({
  item,
  decisions,
}: {
  item: OrganizerVerificationQueueItem;
  decisions: OrganizerVerificationDecisionRow[];
}) {
  const [state, formAction, pending] = useActionState(
    decideOrganizerVerificationAction,
    initial,
  );

  return (
    <article
      className="rounded-none border border-white/10 bg-arena-900 p-5 text-white"
      aria-labelledby={`ov-case-${item.caseId}`}
    >
      <h2
        id={`ov-case-${item.caseId}`}
        className="font-display text-lg font-extrabold tracking-tight uppercase"
      >
        {item.organizerName}
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        @{item.organizerSlug} · {verificationUxLabel(item.trustState)} · {item.status}
      </p>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Reference</dt>
          <dd className="font-mono text-xs break-all text-slate-200">{item.publicReference}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Submitted</dt>
          <dd className="text-slate-200">{new Date(item.submittedAt).toLocaleString()}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Case</dt>
          <dd className="font-mono text-xs break-all text-slate-300">{item.caseId}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">
            Discord evidence (recorded)
          </dt>
          <dd className="break-all text-slate-200">{item.discordEvidenceRef ?? "—"}</dd>
        </div>
      </dl>

      {item.status === "submitted" || item.status === "under_review" ? (
        <form action={formAction} className="mt-5 space-y-3 rounded-none border border-white/10 p-3">
          <input type="hidden" name="case_id" value={item.caseId} />
          <label className="block text-sm text-slate-300">
            Discord evidence / review reference
            <input
              name="discord_evidence_ref"
              type="text"
              maxLength={500}
              defaultValue={item.discordEvidenceRef ?? ""}
              placeholder="Message link or manual note"
              className={fieldClass}
            />
          </label>
          <label className="block text-sm text-slate-300">
            Decision reason (required for reject)
            <textarea
              name="reason"
              minLength={5}
              maxLength={500}
              rows={3}
              className={`${fieldClass} min-h-[88px]`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {item.status === "submitted" ? (
              <button
                type="submit"
                name="decision"
                value="under_review"
                disabled={pending}
                className="inline-flex min-h-[44px] items-center border border-white/25 px-4 text-sm font-bold uppercase hover:bg-white/10 disabled:opacity-60"
              >
                Mark under review
              </button>
            ) : null}
            <button
              type="submit"
              name="decision"
              value="approve"
              disabled={pending}
              className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold uppercase hover:bg-accent-700 disabled:opacity-60"
            >
              Approve
            </button>
            <button
              type="submit"
              name="decision"
              value="reject"
              disabled={pending}
              className="inline-flex min-h-[44px] items-center border border-rose-400/50 px-4 text-sm font-bold text-rose-200 uppercase hover:bg-rose-500/10 disabled:opacity-60"
            >
              Reject
            </button>
          </div>
        </form>
      ) : null}

      {item.status === "confirmed" ? (
        <form action={formAction} className="mt-5 space-y-3 rounded-none border border-rose-400/30 p-3">
          <input type="hidden" name="case_id" value={item.caseId} />
          <input type="hidden" name="decision" value="revoke" />
          <label className="block text-sm text-slate-300">
            Discord evidence / review reference
            <input
              name="discord_evidence_ref"
              type="text"
              maxLength={500}
              defaultValue={item.discordEvidenceRef ?? ""}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm text-slate-300">
            Revoke reason (required)
            <textarea
              name="reason"
              required
              minLength={5}
              maxLength={500}
              rows={2}
              className={`${fieldClass} min-h-[72px]`}
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[44px] items-center border border-rose-400 px-4 text-sm font-bold text-rose-100 uppercase hover:bg-rose-500/20 disabled:opacity-60"
          >
            Revoke verification
          </button>
        </form>
      ) : null}

      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "mt-3 text-sm text-emerald-300"
              : "mt-3 text-sm text-amber-200"
          }
        >
          {state.message}
        </p>
      ) : null}

      {decisions.length > 0 ? (
        <div className="mt-5 border-t border-white/10 pt-4">
          <h3 className="text-xs font-bold tracking-[0.16em] text-slate-400 uppercase">
            Decision history
          </h3>
          <ul className="mt-2 space-y-2 text-sm text-slate-300">
            {decisions.map((d) => (
              <li key={d.id} className="rounded-none border border-white/10 px-3 py-2">
                <p>
                  {d.fromStatus} → {d.toStatus}
                  <span className="text-slate-500">
                    {" "}
                    · {new Date(d.createdAt).toLocaleString()}
                  </span>
                </p>
                {d.reason ? <p className="mt-1 text-slate-400">{d.reason}</p> : null}
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  Reviewer {d.actorId}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
