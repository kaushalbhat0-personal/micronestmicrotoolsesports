"use client";

import { useActionState } from "react";
import {
  setGameVisibilityAction,
  type SettingsActionState,
} from "../actions";
import {
  studioHeading,
  studioMuted,
  studioPanel,
  studioSecondaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

interface GameVisibility {
  game_key: string;
  ign: string;
  is_visible: boolean;
}

export function GameVisibilitySection({
  games,
  masterDiscoverable,
}: {
  games: GameVisibility[];
  masterDiscoverable: boolean;
}) {
  const [state, action, pending] = useActionState(setGameVisibilityAction, initialState);
  return (
    <section aria-labelledby="game-visibility-heading" className={studioPanel}>
      <h2 id="game-visibility-heading" className={studioHeading}>
        Game visibility
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Control each game profile independently. A game appears in public discovery only when both
        master discoverability and this per-game switch are on.
        {!masterDiscoverable
          ? " Master discoverability is currently off, so no game profile is publicly visible."
          : ""}
      </p>
      {games.length === 0 ? (
        <p className={`mt-3 ${studioMuted}`}>No game profiles yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {games.map((game) => (
            <li
              key={game.game_key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3"
            >
              <div>
                <p className="text-sm font-medium text-paper">
                  {game.game_key} · {game.ign}
                </p>
                <p className={`text-sm ${game.is_visible ? "text-success" : "text-slate-light"}`}>
                  {game.is_visible ? "Visible" : "Hidden"}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={action}>
                  <input type="hidden" name="game_key" value={game.game_key} />
                  <input type="hidden" name="is_visible" value="true" />
                  <button
                    type="submit"
                    disabled={pending || game.is_visible}
                    className={studioSecondaryBtn}
                  >
                    Show
                  </button>
                </form>
                <form action={action}>
                  <input type="hidden" name="game_key" value={game.game_key} />
                  <input type="hidden" name="is_visible" value="false" />
                  <button
                    type="submit"
                    disabled={pending || !game.is_visible}
                    className={studioSecondaryBtn}
                  >
                    Hide
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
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
