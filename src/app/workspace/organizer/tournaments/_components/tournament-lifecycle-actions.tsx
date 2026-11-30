"use client";

import { useActionState } from "react";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import {
  canSubmitTournamentLifecycle,
  canWithdrawTournamentLifecycle,
} from "@/features/tournaments/domain/moderation";
import { Button, Textarea } from "@/components/ui";
import {
  submitTournamentForReviewAction,
  withdrawTournamentAction,
} from "../../actions";
import type { OrganizerWorkspaceActionState } from "../../_lib/boundary";
import { FormBanner } from "./tournament-form-fields";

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
    <div className="grid gap-4">
      {showSubmit ? (
        <form
          action={submitAction}
          className="rounded-none border border-white/10 bg-arena-900 p-4 sm:p-5"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <h3 className="font-display text-sm font-extrabold tracking-wide text-white uppercase">
            {isWithdrawnSubmit ? "Submit withdrawn listing for review" : "Submit for review"}
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            {isWithdrawnSubmit
              ? "Moderators will republish the listing or return it to draft with feedback. You cannot edit while it is pending review."
              : "Moderators will publish the listing or return it to draft with feedback. You cannot edit while it is pending review."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Organiser verification does not grant publishing approval.
          </p>
          {submitState.message !== "" ? (
            <div className="mt-3">
              <FormBanner
                tone={submitState.ok ? "success" : "warning"}
                role={submitState.ok ? "status" : "alert"}
              >
                {submitState.message}
              </FormBanner>
            </div>
          ) : null}
          <Button type="submit" variant="primary" className="mt-3" disabled={submitPending}>
            {submitPending ? "Submitting…" : "Submit for review"}
          </Button>
        </form>
      ) : null}

      {showWithdraw ? (
        <form
          action={withdrawAction}
          className="rounded-none border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <h3 className="font-display text-sm font-extrabold tracking-wide text-amber-100 uppercase">
            Withdraw published listing
          </h3>
          <p className="mt-1 text-sm text-amber-50/90">
            Withdrawal removes the tournament from public discovery immediately. A reason is
            required. You can revise afterward and submit again for moderator republish review.
          </p>
          <label className="mt-3 grid gap-1.5 text-sm">
            <span className="font-semibold text-amber-50">
              Withdrawal reason <span className="text-red-300">*</span>
            </span>
            <Textarea
              name="reason"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              className="border-amber-500/40 bg-arena-950 text-white placeholder:text-slate-500"
              placeholder="Why are you withdrawing this listing?"
            />
          </label>
          {withdrawState.message !== "" ? (
            <div className="mt-3">
              <FormBanner
                tone={withdrawState.ok ? "success" : "danger"}
                role={withdrawState.ok ? "status" : "alert"}
              >
                {withdrawState.message}
              </FormBanner>
            </div>
          ) : null}
          <Button type="submit" variant="danger" className="mt-3" disabled={withdrawPending}>
            {withdrawPending ? "Withdrawing…" : "Confirm withdrawal"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
