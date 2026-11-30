"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { updateTournamentDraftAction } from "../../actions";
import type { OrganizerWorkspaceActionState } from "../../_lib/boundary";
import { TournamentLifecycleActions } from "./tournament-lifecycle-actions";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import { canEditTournamentLifecycle } from "@/features/tournaments/domain/moderation";
import { tournamentStatusLabel } from "@/features/tournaments/domain/presentation";
import {
  DateTimeFields,
  DescriptionField,
  FormBanner,
  FormSection,
  FormatSelect,
  RegionSelect,
  TextField,
  TimezoneSelect,
} from "./tournament-form-fields";

const initialState: OrganizerWorkspaceActionState = { ok: false, message: "" };

export type TournamentEditFormInitial = {
  title: string;
  regionCode: string;
  format: string;
  timezone: string;
  startsDate: string;
  startsTime: string;
  endsDate: string;
  endsTime: string;
  registrationUrl: string;
  description: string;
  contactInstructions: string;
  entryFeeRupees: string;
  prizePoolRupees: string;
  registrationClosesDate: string;
  registrationClosesTime: string;
  slug: string;
  gameLabel: string;
};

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
  initial: TournamentEditFormInitial;
}) {
  const [state, action, pending] = useActionState(updateTournamentDraftAction, initialState);
  const editable = canEditTournamentLifecycle(lifecycle);

  return (
    <div className="mt-6 grid gap-4">
      {rejectionReason !== null && lifecycle === "draft" ? (
        <FormBanner tone="warning" title="Returned to draft">
          <p>{rejectionReason}</p>
          <p className="mt-2">Revise the listing below, then submit again for review.</p>
        </FormBanner>
      ) : null}

      {lifecycle === "submitted" ? (
        <FormBanner tone="info">
          Pending review — editing is locked until a moderator decides. Organiser verification is
          separate from tournament approval.
        </FormBanner>
      ) : null}

      {!editable ? (
        <FormBanner tone="info">
          Status: {tournamentStatusLabel(lifecycle)}. Field edits are locked for this status.
          Lifecycle changes use the actions below.
        </FormBanner>
      ) : null}

      {editable ? (
        <form action={action} className="grid gap-4">
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <input type="hidden" name="entryFeeCurrency" value="INR" />
          <input type="hidden" name="prizePoolCurrency" value="INR" />

          <FormSection
            id="basics-heading"
            title="1. Tournament basics"
            description="The public URL and game stay locked after creation — editing the title will not rename the URL."
          >
            <TextField
              id="title"
              label="Tournament title"
              name="title"
              defaultValue={initial.title}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <p className="text-sm font-semibold text-slate-200">Public URL</p>
                <p className="min-h-[44px] break-all border border-white/15 bg-arena-950 px-3 py-2 font-mono text-sm text-slate-300">
                  /tournaments/{initial.slug}
                </p>
                <p className="text-xs text-slate-400">
                  Generated when this draft was created. Stable across edits, withdraw, and resubmit.
                </p>
              </div>
              <div className="min-w-0 space-y-1.5">
                <p className="text-sm font-semibold text-slate-200">Game</p>
                <p className="min-h-[44px] border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white">
                  {initial.gameLabel}
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <RegionSelect
                id="regionCode"
                name="regionCode"
                defaultValue={initial.regionCode}
                required
              />
              <FormatSelect
                id="format"
                name="format"
                defaultValue={initial.format}
                required
              />
            </div>
          </FormSection>

          <FormSection
            id="schedule-heading"
            title="2. Schedule and timing"
            description="Times are shown in your selected zone and stored as precise instants."
          >
            <TimezoneSelect
              id="timezone"
              name="timezone"
              defaultValue={initial.timezone}
              required
            />
            <DateTimeFields
              dateId="startsDate"
              timeId="startsTime"
              dateName="startsDate"
              timeName="startsTime"
              label="Starts"
              required
              defaultDate={initial.startsDate}
              defaultTime={initial.startsTime}
              hint="Start must be before the end."
            />
            <DateTimeFields
              dateId="endsDate"
              timeId="endsTime"
              dateName="endsDate"
              timeName="endsTime"
              label="Ends"
              required
              defaultDate={initial.endsDate}
              defaultTime={initial.endsTime}
            />
          </FormSection>

          <FormSection
            id="prize-heading"
            title="3. Prize and entry"
            description="Amounts in Indian Rupees. Blank = not disclosed. 0 = free entry."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="entryFeeRupees"
                label="Entry fee"
                name="entryFeeRupees"
                optional
                prefix="₹"
                inputMode="decimal"
                defaultValue={initial.entryFeeRupees}
                placeholder="0 or leave blank"
                hint="Blank means not disclosed; 0 means free."
              />
              <TextField
                id="prizePoolRupees"
                label="Prize pool"
                name="prizePoolRupees"
                optional
                prefix="₹"
                inputMode="decimal"
                defaultValue={initial.prizePoolRupees}
                placeholder="Leave blank if not disclosed"
              />
            </div>
          </FormSection>

          <FormSection id="registration-heading" title="4. Registration">
            <TextField
              id="registrationUrl"
              label="Registration link"
              name="registrationUrl"
              defaultValue={initial.registrationUrl}
              required
              type="url"
              inputMode="url"
              hint="Must be https. External registration only."
            />
            <TextField
              id="contactInstructions"
              label="Contact instructions"
              name="contactInstructions"
              optional
              defaultValue={initial.contactInstructions}
            />
            <DateTimeFields
              dateId="registrationClosesDate"
              timeId="registrationClosesTime"
              dateName="registrationClosesDate"
              timeName="registrationClosesTime"
              label="Registration closes"
              defaultDate={initial.registrationClosesDate}
              defaultTime={initial.registrationClosesTime}
              hint="Optional."
            />
          </FormSection>

          <FormSection id="eligibility-heading" title="5. Eligibility and description">
            <DescriptionField
              id="description"
              name="description"
              defaultValue={initial.description}
            />
          </FormSection>

          <FormSection
            id="review-heading"
            title="6. Review and save"
            description="Saving updates the draft only. Submit for review separately. Organiser verification does not grant publishing approval."
          >
            {state.message !== "" ? (
              <FormBanner
                tone={state.ok ? "success" : "warning"}
                role={state.ok ? "status" : "alert"}
              >
                {state.message}
              </FormBanner>
            ) : null}
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </FormSection>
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
