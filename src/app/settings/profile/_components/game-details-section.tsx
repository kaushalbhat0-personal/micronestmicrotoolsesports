"use client";

import { useActionState } from "react";
import {
  BGMI_PLAY_MODES,
  BGMI_REGION_VOCABULARY,
  BGMI_ROLES,
} from "@/features/player-profile/schemas/game";
import {
  updateGameDetailsAction,
  type SettingsActionState,
} from "../actions";
import {
  studioChip,
  studioHeading,
  studioHelp,
  studioInput,
  studioLabel,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

const AVAILABILITY_SUGGESTIONS = [
  "weeknights",
  "weekends",
  "mornings",
  "afternoons",
  "evenings",
  "flexible",
] as const;

export interface GameDetailsValues {
  game_key: string;
  ign: string;
  primary_role: string | null;
  region_code: string | null;
  play_modes: ReadonlyArray<string>;
  availability: ReadonlyArray<string>;
}

export function GameDetailsSection({ game }: { game: GameDetailsValues }) {
  const [state, action, pending] = useActionState(updateGameDetailsAction, initialState);
  const selectedModes = new Set(game.play_modes);
  const selectedAvailability = new Set(game.availability);

  return (
    <section
      id="studio-game"
      aria-labelledby={`game-details-${game.game_key}`}
      className={studioPanel}
    >
      <h2 id={`game-details-${game.game_key}`} className={studioHeading}>
        Game identity · {game.game_key.toUpperCase()}
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Public IGN, role, region, play modes, and availability. Private BGMI Player ID stays in the
        disclosure below — it never appears on the live card.
      </p>
      <form action={action} className="mt-5 grid gap-5">
        <input type="hidden" name="game_key" value={game.game_key} />
        <div>
          <label htmlFor={`ign-${game.game_key}`} className={studioLabel}>
            In-game name (IGN)
          </label>
          <input
            id={`ign-${game.game_key}`}
            name="ign"
            type="text"
            required
            minLength={2}
            maxLength={30}
            defaultValue={game.ign}
            className={studioInput}
          />
        </div>

        <fieldset>
          <legend className={studioLabel}>
            Primary role <span className="normal-case tracking-normal text-slate-mid">(optional)</span>
          </legend>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            <li>
              <label className={studioChip}>
                <input
                  type="radio"
                  name="primary_role"
                  value=""
                  defaultChecked={game.primary_role === null || game.primary_role === ""}
                  className="size-4 accent-accent-600"
                />
                Flexible / unset
              </label>
            </li>
            {BGMI_ROLES.map((role) => (
              <li key={role}>
                <label className={studioChip}>
                  <input
                    type="radio"
                    name="primary_role"
                    value={role}
                    defaultChecked={game.primary_role === role}
                    className="size-4 accent-accent-600"
                  />
                  {role}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={studioLabel}>
            Region <span className="normal-case tracking-normal text-slate-mid">(optional)</span>
          </legend>
          <ul className="mt-2 flex flex-wrap gap-2">
            <li>
              <label className={studioChip}>
                <input
                  type="radio"
                  name="region_code"
                  value=""
                  defaultChecked={game.region_code === null || game.region_code === ""}
                  className="size-4 accent-accent-600"
                />
                Unset
              </label>
            </li>
            {BGMI_REGION_VOCABULARY.map((region) => (
              <li key={region}>
                <label className={studioChip}>
                  <input
                    type="radio"
                    name="region_code"
                    value={region}
                    defaultChecked={game.region_code === region}
                    className="size-4 accent-accent-600"
                  />
                  {region}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={studioLabel}>Play modes</legend>
          <ul className="mt-2 flex flex-wrap gap-2">
            {BGMI_PLAY_MODES.map((mode) => (
              <li key={mode}>
                <label className={studioChip}>
                  <input
                    type="checkbox"
                    name="play_modes"
                    value={mode}
                    defaultChecked={selectedModes.has(mode)}
                    className="size-4 accent-accent-600"
                  />
                  {mode}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={studioLabel}>
            Availability{" "}
            <span className="normal-case tracking-normal text-slate-mid">(optional)</span>
          </legend>
          <ul className="mt-2 flex flex-wrap gap-2">
            {AVAILABILITY_SUGGESTIONS.map((slot) => (
              <li key={slot}>
                <label className={studioChip}>
                  <input
                    type="checkbox"
                    name="availability"
                    value={slot}
                    defaultChecked={selectedAvailability.has(slot)}
                    className="size-4 accent-accent-600"
                  />
                  {slot}
                </label>
              </li>
            ))}
          </ul>
          <p className={studioHelp}>Suggested windows — shape-validated only.</p>
        </fieldset>

        <div>
          <button type="submit" disabled={pending} className={studioPrimaryBtn}>
            {pending ? "Saving…" : "Save game profile"}
          </button>
        </div>
      </form>
      {state.message.length > 0 ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={`mt-3 ${state.ok ? studioStatusOk : studioStatusErr}`}
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
