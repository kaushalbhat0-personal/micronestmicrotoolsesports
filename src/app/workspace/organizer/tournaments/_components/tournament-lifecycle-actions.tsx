"use client";

import { useActionState } from "react";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import {
  canSubmitTournamentLifecycle,
  canWithdrawTournamentLifecycle,
} from "@/features/tournaments/domain/moderation";
import {
  submitTournamentForReviewAction,
  withdrawTournamentAction,
} from "../../actions";
import type { OrganizerWorkspaceActionState } from "../../_lib/boundary";

const initial: OrganizerWorkspaceActionState = { ok: false, message: "" };

export function TournamentLifecycleActions({
  tournamentId,
  lifecycle,
  canWithdrawRole,
}: {
  tournamentId: string;
  lifecycle: OrganizerTournamentLifecycle;
  canWithdrawRole: boolean;
}) {
  const [submitState, submitAction, submitPending] = useActionState(
    submitTournamentForReviewAction,
    initial,
  );
  const [withdrawState, withdrawAction, withdrawPending] = useActionState(
    withdrawTournamentAction,
    initial,
  );

  const showSubmit = canSubmitTournamentLifecycle(lifecycle);
  const showWithdraw = canWithdrawTournamentLifecycle(lifecycle) && canWithdrawRole;
  const isWithdrawnSubmit = lifecycle === "unpublished";

  if (!showSubmit && !showWithdraw) {
    return null;
  }

  return (
    <div className="mt-4 grid gap-4">
      {showSubmit ? (
        <form
          action={submitAction}
          className="rounded-md border border-slate-200 bg-slate-50 p-4"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <h3 className="text-sm font-semibold text-slate-900">
            {isWithdrawnSubmit ? "Submit withdrawn listing for review" : "Submit for review"}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {isWithdrawnSubmit
              ? "Moderators will republish the listing or return it to draft with feedback. You cannot edit while it is pending review."
              : "Moderators will publish the listing or return it to draft with feedback. You cannot edit while it is pending review."}
          </p>
          {submitState.message !== "" ? (
            <p
              role={submitState.ok ? "status" : "alert"}
              className={`mt-3 rounded-md px-3 py-2 text-sm ${
                submitState.ok
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {submitState.message}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitPending}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitPending ? "Submitting…" : "Submit for review"}
          </button>
        </form>
      ) : null}

      {showWithdraw ? (
        <form
          action={withdrawAction}
          className="rounded-md border border-amber-200 bg-amber-50 p-4"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <h3 className="text-sm font-semibold text-amber-950">Withdraw published listing</h3>
          <p className="mt-1 text-sm text-amber-900">
            Withdrawal removes the tournament from public discovery immediately. A reason is
            required. You can revise afterward and submit again for moderator republish review.
          </p>
          <label className="mt-3 grid gap-1 text-sm">
            <span className="font-medium text-amber-950">Withdrawal reason *</span>
            <textarea
              name="reason"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              className="rounded-md border border-amber-300 bg-white px-3 py-2 text-slate-900"
              placeholder="Why are you withdrawing this listing?"
            />
          </label>
          {withdrawState.message !== "" ? (
            <p
              role={withdrawState.ok ? "status" : "alert"}
              className={`mt-3 rounded-md px-3 py-2 text-sm ${
                withdrawState.ok
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {withdrawState.message}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={withdrawPending}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-md border border-amber-800 bg-amber-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {withdrawPending ? "Withdrawing…" : "Confirm withdrawal"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
