"use client";

import { useActionState } from "react";
import {
  deletePlayerProfileAction,
  removeGameProfileAction,
  type SettingsActionState,
} from "../actions";
import {
  studioDangerBtn,
  studioHeading,
  studioInput,
  studioLabel,
  studioMuted,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function DangerZoneSection({
  handle,
  games,
}: {
  handle: string;
  games: Array<{ game_key: string; ign: string }>;
}) {
  const [removeState, removeAction, removePending] = useActionState(
    removeGameProfileAction,
    initialState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deletePlayerProfileAction,
    initialState,
  );
  return (
    <section
      aria-labelledby="danger-zone-heading"
      className="rounded-[4px] border border-danger/40 bg-arena-900 p-5 sm:p-6"
    >
      <h2 id="danger-zone-heading" className={`${studioHeading} text-danger`}>
        Delete
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Deletion is immediate and permanent. There is no grace period or recovery. Deleting your
        player profile does not delete your login or account.
      </p>

      <h3 className="mt-5 text-sm font-semibold text-paper">Remove a game profile</h3>
      {games.length === 0 ? (
        <p className={`mt-1 ${studioMuted}`}>No game profiles to remove.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {games.map((game) => (
            <li
              key={game.game_key}
              className="rounded-[4px] border border-arena-line bg-arena-950 px-3 py-3"
            >
              <form action={removeAction} className="flex flex-col gap-3">
                <input type="hidden" name="game_key" value={game.game_key} />
                <span className="text-sm text-paper">
                  {game.game_key} · {game.ign}
                </span>
                <label className="flex items-start gap-2 text-sm text-steel-100">
                  <input type="checkbox" name="confirm" value="yes" required className="mt-1 size-4" />
                  <span>I understand this removes this game profile permanently.</span>
                </label>
                <button type="submit" disabled={removePending} className={studioDangerBtn}>
                  Remove {game.game_key}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {removeState.message.length > 0 ? (
        <p role="status" className={`mt-3 ${studioStatusOk}`}>
          {removeState.message}
        </p>
      ) : null}

      <h3 className="mt-6 text-sm font-semibold text-paper">Delete player profile</h3>
      <p className={`mt-1 ${studioMuted}`}>
        This deletes your canonical player profile and all associated game profiles, plus your
        avatar. Your login stays intact and your handle becomes available again immediately.
      </p>
      <form action={deleteAction} className="mt-3 flex max-w-md flex-col gap-3">
        <label htmlFor="confirm-handle-input" className={studioLabel}>
          Type your handle (<span className="normal-case tracking-normal">{handle}</span>) to confirm
        </label>
        <input
          id="confirm-handle-input"
          name="confirm_handle"
          type="text"
          autoComplete="off"
          required
          className={studioInput}
        />
        <label className="flex items-start gap-2 text-sm text-steel-100">
          <input type="checkbox" name="confirm" value="yes" required className="mt-1 size-4" />
          <span>
            I understand this permanently deletes my player profile and all my game profiles.
          </span>
        </label>
        <div>
          <button type="submit" disabled={deletePending} className={studioDangerBtn}>
            Delete my player profile
          </button>
        </div>
      </form>
      {deleteState.message.length > 0 ? (
        <p role="status" className={`mt-3 ${studioStatusOk}`}>
          {deleteState.message}
        </p>
      ) : null}
    </section>
  );
}
