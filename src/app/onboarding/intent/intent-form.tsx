"use client";

import { useActionState } from "react";
import type { PlayerKind, TeamSituation } from "@/features/player-profile/domain/player-intent";
import {
  PlayerKindRadioGroup,
  TeamSituationRadioGroup,
} from "@/features/player-profile/components/intent-radio-group";
import {
  saveIntentOnboardingAction,
  skipIntentOnboardingAction,
  type IntentOnboardingActionState,
} from "./actions";

const initialState: IntentOnboardingActionState = { ok: false, message: "" };

const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-accent-600 px-4 py-2 text-sm font-semibold text-paper hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50";

const secondaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-arena-line bg-transparent px-4 py-2 text-sm font-semibold text-paper hover:bg-arena-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50";

export function IntentOnboardingForm({
  defaultPlayerKind = null,
  defaultTeamSituation = null,
}: {
  defaultPlayerKind?: PlayerKind | null;
  defaultTeamSituation?: TeamSituation | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveIntentOnboardingAction,
    initialState,
  );

  return (
    <div className="grid gap-6">
      <form action={formAction} aria-label="How you play" className="grid gap-6">
        <PlayerKindRadioGroup defaultValue={defaultPlayerKind} />
        <TeamSituationRadioGroup defaultValue={defaultTeamSituation} />

        {state.message.length > 0 ? (
          <p className="text-sm text-danger" role="alert">
            {state.message}
          </p>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button type="submit" className={primaryBtn} disabled={pending}>
            {pending ? "Saving…" : "Save and continue"}
          </button>
        </div>
      </form>

      <form action={skipIntentOnboardingAction}>
        <button type="submit" className={secondaryBtn}>
          Skip for now
        </button>
      </form>
    </div>
  );
}
