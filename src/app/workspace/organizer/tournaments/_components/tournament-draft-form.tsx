"use client";

import { useActionState, useEffect, useState } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import {
  slugifyTournamentTitle,
  tournamentPublicPathPreview,
} from "@/features/tournaments/domain/slug";
import { createTournamentDraftAction } from "../../actions";
import type { OrganizerWorkspaceActionState } from "../../_lib/boundary";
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

export function TournamentDraftForm({ organizerId }: { organizerId: string }) {
  const [state, action, pending] = useActionState(createTournamentDraftAction, initialState);
  const [title, setTitle] = useState("");
  const router = useRouter();

  const previewSlug = slugifyTournamentTitle(title);
  const previewPath = tournamentPublicPathPreview(previewSlug);

  useEffect(() => {
    if (state.ok && state.nextHref) {
      router.push(state.nextHref as Route);
    }
  }, [state.ok, state.nextHref, router]);

  return (
    <form action={action} className="mt-6 grid gap-4">
      <input type="hidden" name="organizerId" value={organizerId} />
      <input type="hidden" name="gameKey" value="bgmi" />
      <input type="hidden" name="entryFeeCurrency" value="INR" />
      <input type="hidden" name="prizePoolCurrency" value="INR" />

      <FormSection
        id="basics-heading"
        title="1. Tournament basics"
        description="Name the event. FRAGIX generates the public URL automatically from the title."
      >
        <label className="grid gap-1.5 text-sm">
          <span className="font-semibold text-slate-200">
            Tournament title <span className="text-xs font-medium text-red-400">*</span>
          </span>
          <input
            id="title"
            name="title"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="City Clash Cup"
            className="min-h-[44px] w-full border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-600"
          />
          <span className="text-xs text-slate-400">
            Shown on discovery cards and the public listing.
          </span>
        </label>

        <div className="min-w-0 space-y-1.5" aria-live="polite">
          <p className="text-sm font-semibold text-slate-200">Public URL</p>
          <p className="min-h-[44px] break-all border border-white/15 bg-arena-950 px-3 py-2 font-mono text-sm text-slate-300">
            {title.trim().length === 0 ? "/tournaments/…" : previewPath}
          </p>
          <p className="text-xs text-slate-400">
            Generated automatically from the title. If that URL is already taken, FRAGIX adds a short
            suffix. The URL locks after you save and does not change if you edit the title later.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-semibold text-slate-200">Game</p>
            <p className="min-h-[44px] border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white">
              BGMI
            </p>
            <p className="text-xs text-slate-400">Only BGMI is available in this phase.</p>
          </div>
          <RegionSelect id="regionCode" name="regionCode" required />
        </div>
        <FormatSelect id="format" name="format" required />
      </FormSection>

      <FormSection
        id="schedule-heading"
        title="2. Schedule and timing"
        description="Pick local dates and times. Stored as precise instants; shown in India Standard Time on public pages by default."
      >
        <TimezoneSelect id="timezone" name="timezone" required />
        <DateTimeFields
          dateId="startsDate"
          timeId="startsTime"
          dateName="startsDate"
          timeName="startsTime"
          label="Starts"
          required
          hint="Start must be before the end."
        />
        <DateTimeFields
          dateId="endsDate"
          timeId="endsTime"
          dateName="endsDate"
          timeName="endsTime"
          label="Ends"
          required
        />
      </FormSection>

      <FormSection
        id="prize-heading"
        title="3. Prize and entry"
        description="Enter amounts in Indian Rupees. Leave blank if not disclosed. Use 0 for free entry."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="entryFeeRupees"
            label="Entry fee"
            name="entryFeeRupees"
            optional
            prefix="₹"
            inputMode="decimal"
            placeholder="0 or leave blank"
            hint="Examples: 99 · 1,234.50 · 1,00,000. Blank means not disclosed; 0 means free."
          />
          <TextField
            id="prizePoolRupees"
            label="Prize pool"
            name="prizePoolRupees"
            optional
            prefix="₹"
            inputMode="decimal"
            placeholder="Leave blank if not disclosed"
            hint="Total prize money in rupees. Blank means not disclosed."
          />
        </div>
      </FormSection>

      <FormSection
        id="registration-heading"
        title="4. Registration"
        description="FRAGIX hands players off to your external registration page. Native registration is not available yet."
      >
        <TextField
          id="registrationUrl"
          label="Registration link"
          name="registrationUrl"
          required
          type="url"
          inputMode="url"
          placeholder="https://organizer.example/register"
          hint="Must be https. No login credentials in the URL."
        />
        <TextField
          id="contactInstructions"
          label="Contact instructions"
          name="contactInstructions"
          optional
          placeholder="Optional notes for players (≤ 500 characters)"
          hint="Optional. Shown near registration."
        />
        <DateTimeFields
          dateId="registrationClosesDate"
          timeId="registrationClosesTime"
          dateName="registrationClosesDate"
          timeName="registrationClosesTime"
          label="Registration closes"
          hint="Optional. Leave blank if registration stays open until the event."
        />
      </FormSection>

      <FormSection
        id="eligibility-heading"
        title="5. Eligibility and description"
        description="Tell players what to expect. Optional but recommended before you submit for review."
      >
        <DescriptionField id="description" name="description" />
      </FormSection>

      <FormSection
        id="review-heading"
        title="6. Review and submit"
        description="Saving creates a private draft. Public discovery only shows published listings after moderator approval. Organiser verification does not grant publishing approval."
      >
        {state.message !== "" ? (
          <FormBanner tone={state.ok ? "success" : "warning"} role={state.ok ? "status" : "alert"}>
            {state.message}
          </FormBanner>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : "Save draft"}
          </Button>
        </div>
      </FormSection>
    </form>
  );
}
