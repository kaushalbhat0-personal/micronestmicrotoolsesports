"use client";

import { useActionState } from "react";
import { updateTournamentDraftAction } from "../../actions";
import type { OrganizerWorkspaceActionState } from "../../_lib/boundary";
import { TournamentLifecycleActions } from "./tournament-lifecycle-actions";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import { canEditTournamentLifecycle } from "@/features/tournaments/domain/moderation";

const initialState: OrganizerWorkspaceActionState = { ok: false, message: "" };

function Field({
  label,
  name,
  defaultValue,
  type,
  hint,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-slate-700">
        {label}
        {required ? " *" : ""}
      </span>
      <input
        name={name}
        defaultValue={defaultValue}
        type={type ?? "text"}
        required={required}
        className="rounded-md border border-slate-300 px-3 py-2"
      />
      {hint !== undefined ? <span className="text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function TournamentEditForm({
  tournamentId,
  lifecycle,
  canWithdrawRole,
  rejectionReason,
  initial,
}: {
  tournamentId: string;
  lifecycle: OrganizerTournamentLifecycle;
  canWithdrawRole: boolean;
  rejectionReason: string | null;
  initial: {
    title: string;
    regionCode: string;
    format: string;
    startsAt: string;
    endsAt: string;
    timezone: string;
    registrationUrl: string;
    description: string;
    contactInstructions: string;
    entryFeeMinor: string;
    entryFeeCurrency: string;
    prizePoolMinor: string;
    prizePoolCurrency: string;
  };
}) {
  const [state, action, pending] = useActionState(updateTournamentDraftAction, initialState);
  const editable = canEditTournamentLifecycle(lifecycle);

  return (
    <div className="mt-6">
      {rejectionReason !== null && lifecycle === "draft" ? (
        <div
          role="status"
          className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <p className="font-semibold">Returned to draft</p>
          <p className="mt-1">{rejectionReason}</p>
          <p className="mt-2 text-amber-900">
            Revise the listing below, then submit again for review.
          </p>
        </div>
      ) : null}

      {lifecycle === "submitted" ? (
        <p
          role="status"
          className="mb-4 rounded-md border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950"
        >
          Pending review — editing is locked until a moderator decides. Organiser verification is
          separate from tournament approval.
        </p>
      ) : null}

      {editable ? (
        <form
          action={action}
          className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <p className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Locked through edits: slug and game. Lifecycle changes go through submit, withdraw, or
            moderator decision — not this form.
          </p>
          <Field label="Tournament title" name="title" defaultValue={initial.title} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Region code"
              name="regionCode"
              defaultValue={initial.regionCode}
              required
              hint="BGMI vocabulary regions only."
            />
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-slate-700">Format *</span>
              <select
                name="format"
                required
                defaultValue={initial.format}
                className="rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="team">Teams</option>
                <option value="individual">Individual players</option>
                <option value="both">Teams and individual players</option>
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Starts at (UTC ISO)"
              name="startsAt"
              defaultValue={initial.startsAt}
              required
            />
            <Field label="Ends at (UTC ISO)" name="endsAt" defaultValue={initial.endsAt} required />
          </div>
          <Field
            label="Timezone (IANA)"
            name="timezone"
            defaultValue={initial.timezone}
            required
            hint="Display-only. Must be a valid IANA timezone."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Entry fee (minor units)"
              name="entryFeeMinor"
              defaultValue={initial.entryFeeMinor}
            />
            <Field
              label="Entry fee currency (ISO)"
              name="entryFeeCurrency"
              defaultValue={initial.entryFeeCurrency}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Prize pool (minor units)"
              name="prizePoolMinor"
              defaultValue={initial.prizePoolMinor}
            />
            <Field
              label="Prize currency (ISO)"
              name="prizePoolCurrency"
              defaultValue={initial.prizePoolCurrency}
            />
          </div>
          <Field
            label="Registration URL (https)"
            name="registrationUrl"
            defaultValue={initial.registrationUrl}
            required
            hint="External only. https, no credentials."
          />
          <Field
            label="Contact instructions"
            name="contactInstructions"
            defaultValue={initial.contactInstructions}
          />
          <Field label="Description" name="description" defaultValue={initial.description} />
          {state.message !== "" ? (
            <p
              role={state.ok ? "status" : "alert"}
              className={`rounded-md px-4 py-3 text-sm ${
                state.ok
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {state.message}
            </p>
          ) : null}
          <div>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      ) : null}

      <TournamentLifecycleActions
        tournamentId={tournamentId}
        lifecycle={lifecycle}
        canWithdrawRole={canWithdrawRole}
      />
    </div>
  );
}
