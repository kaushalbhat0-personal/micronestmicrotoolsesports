"use client";

import { useActionState } from "react";
import { updateHandleAction, type SettingsActionState } from "../actions";
import {
  studioHeading,
  studioHelp,
  studioInput,
  studioLabel,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function HandleSection({
  handle,
  nextEligibleAt,
}: {
  handle: string;
  nextEligibleAt: string | null;
}) {
  const [state, action, pending] = useActionState(updateHandleAction, initialState);
  return (
    <section aria-labelledby="handle-heading" className={studioPanel}>
      <h2 id="handle-heading" className={studioHeading}>
        Handle
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Current handle: <strong className="text-paper">@{handle}</strong>
      </p>
      <p className={`mt-1 ${studioMuted}`}>
        {nextEligibleAt === null
          ? "You can change your handle now. After a successful change, the next change unlocks in about 30 days."
          : `You can change your handle again after ${nextEligibleAt}.`}
      </p>
      <form action={action} className="mt-4 flex max-w-md flex-col gap-3">
        <label htmlFor="handle-input" className={studioLabel}>
          New handle (3–20 characters: a–z, 0–9, _)
        </label>
        <input
          id="handle-input"
          name="handle"
          type="text"
          autoComplete="off"
          minLength={3}
          maxLength={20}
          pattern="[a-z0-9_]{3,20}"
          required
          disabled={nextEligibleAt !== null}
          className={studioInput}
        />
        <p className={studioHelp}>Failures never advance the cooldown.</p>
        <div>
          <button
            type="submit"
            disabled={pending || nextEligibleAt !== null}
            className={studioPrimaryBtn}
          >
            Change handle
          </button>
        </div>
      </form>
      {state.message.length > 0 ? (
        <p role="status" className={`mt-3 ${studioStatusOk}`}>
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
