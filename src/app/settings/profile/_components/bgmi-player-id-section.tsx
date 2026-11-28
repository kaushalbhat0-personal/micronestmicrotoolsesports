"use client";

import { useActionState } from "react";
import {
  GAME_USER_ID_MAX_LENGTH,
  GAME_USER_ID_MIN_LENGTH,
} from "@/features/player-profile/schemas/game";
import {
  updateBgmiPlayerIdAction,
  type SettingsActionState,
} from "../actions";
import {
  studioHeading,
  studioHelp,
  studioInput,
  studioLabel,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioSecondaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function BgmiPlayerIdSection({
  gameKey,
  gameUserId,
}: {
  gameKey: string;
  gameUserId: string | null;
}) {
  const [state, action, pending] = useActionState(updateBgmiPlayerIdAction, initialState);
  const hasId = gameUserId !== null && gameUserId.length > 0;

  return (
    <details
      id="bgmi-player-id-settings"
      className={`${studioPanel} group`}
    >
      <summary className="cursor-pointer list-none">
        <h2
          id={`bgmi-id-${gameKey}`}
          className={`${studioHeading} inline-flex items-center gap-2`}
        >
          BGMI Player ID{" "}
          <span className="font-sans text-sm font-normal tracking-normal text-slate-light normal-case">
            (private)
          </span>
        </h2>
        <p className={`mt-2 ${studioMuted}`}>
          Stored only for you and ownership review. Never on the public directory, profile page, or
          share cards.
        </p>
      </summary>
      <div className="mt-4 border-t border-arena-line pt-4">
        <p className={`text-sm text-steel-100`}>
          Current value:{" "}
          <strong className="font-mono tracking-wide text-paper">
            {hasId ? gameUserId : "Not set"}
          </strong>
        </p>
        <p className={`mt-2 ${studioMuted}`}>
          This is not official BGMI verification.
        </p>
        <form action={action} className="mt-4 grid gap-4">
          <input type="hidden" name="game_key" value={gameKey} />
          <div>
            <label htmlFor={`bgmi-player-id-${gameKey}`} className={studioLabel}>
              Player ID
            </label>
            <input
              id={`bgmi-player-id-${gameKey}`}
              name="game_user_id"
              type="text"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={GAME_USER_ID_MAX_LENGTH}
              defaultValue={gameUserId ?? ""}
              placeholder="Your in-game character ID"
              aria-describedby={`bgmi-id-hint-${gameKey}`}
              className={studioInput}
            />
            <p id={`bgmi-id-hint-${gameKey}`} className={studioHelp}>
              {GAME_USER_ID_MIN_LENGTH}–{GAME_USER_ID_MAX_LENGTH} characters. Leading zeroes are
              kept. Leave empty and save to clear.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={pending}
              name="intent"
              value="save"
              className={studioPrimaryBtn}
            >
              {pending ? "Saving…" : hasId ? "Update Player ID" : "Save Player ID"}
            </button>
            {hasId ? (
              <button
                type="submit"
                disabled={pending}
                name="intent"
                value="clear"
                className={studioSecondaryBtn}
              >
                Clear Player ID
              </button>
            ) : null}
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
      </div>
    </details>
  );
}
