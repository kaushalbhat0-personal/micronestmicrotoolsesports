"use client";

import { useActionState } from "react";
import type { PlayerKind, TeamSituation } from "@/features/player-profile/domain/player-intent";
import {
  PLAYER_KIND_LABELS,
  TEAM_SITUATION_LABELS,
} from "@/features/player-profile/domain/player-intent";
import {
  PlayerKindRadioGroup,
  TeamSituationRadioGroup,
} from "@/features/player-profile/components/intent-radio-group";
import {
  setPlayerIntentAction,
  type SettingsActionState,
} from "../actions";
import {
  studioHeading,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function HowYouPlaySection({
  playerKind,
  teamSituation,
}: {
  playerKind: PlayerKind | null;
  teamSituation: TeamSituation | null;
}) {
  const [state, action, pending] = useActionState(setPlayerIntentAction, initialState);
  const hasIntent = playerKind !== null || teamSituation !== null;

  return (
    <section aria-labelledby="how-you-play-heading" className={studioPanel}>
      <h2 id="how-you-play-heading" className={studioHeading}>
        How you play
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Private preferences used to personalize your player journey. Not shown on your public
        profile, not used for verification, and not the same as team membership.
      </p>

      {hasIntent ? (
        <p className={`mt-3 ${studioMuted}`}>
          Current:{" "}
          <span className="text-paper">
            {playerKind !== null ? PLAYER_KIND_LABELS[playerKind] : "No player kind"}
          </span>
          {" · "}
          <span className="text-paper">
            {teamSituation !== null
              ? TEAM_SITUATION_LABELS[teamSituation]
              : "No team situation"}
          </span>
        </p>
      ) : (
        <p className={`mt-3 ${studioMuted}`}>Not set yet. Optional — you can skip forever.</p>
      )}

      <form action={action} aria-label="Edit how you play" className="mt-5 grid gap-6">
        <PlayerKindRadioGroup defaultValue={playerKind} allowClear />
        <TeamSituationRadioGroup defaultValue={teamSituation} allowClear />

        {state.message.length > 0 ? (
          <p
            className={state.ok ? studioStatusOk : studioStatusErr}
            role={state.ok ? "status" : "alert"}
          >
            {state.message}
          </p>
        ) : null}

        <button type="submit" className={studioPrimaryBtn} disabled={pending}>
          {pending ? "Saving…" : "Save how you play"}
        </button>
      </form>
    </section>
  );
}
