"use client";

import { useActionState } from "react";
import {
  updateProfileDetailsAction,
  type SettingsActionState,
} from "../actions";
import {
  studioBody,
  studioHelp,
  studioHeading,
  studioInput,
  studioLabel,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

export function ProfileDetailsSection({
  displayName,
  bio,
  countryCode,
}: {
  displayName: string;
  bio: string | null;
  countryCode: string | null;
}) {
  const [state, action, pending] = useActionState(updateProfileDetailsAction, initialState);

  return (
    <section
      id="studio-personal"
      aria-labelledby="profile-details-heading"
      className={studioPanel}
    >
      <h2 id="profile-details-heading" className={studioHeading}>
        Personal identity
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Public display name, bio, and country (ISO alpha-2). Completeness needs a display name plus
        an avatar or bio. Self-reported — not a verification badge. Handle changes live under
        Account controls.
      </p>
      <form action={action} className="mt-5 grid gap-4">
        <div>
          <label htmlFor="settings-display-name" className={studioLabel}>
            Display name
          </label>
          <input
            id="settings-display-name"
            name="display_name"
            type="text"
            required
            maxLength={40}
            defaultValue={displayName}
            autoComplete="nickname"
            className={studioInput}
          />
        </div>
        <div>
          <label htmlFor="settings-bio" className={studioLabel}>
            Short bio <span className="normal-case tracking-normal text-slate-mid">(optional)</span>
          </label>
          <textarea
            id="settings-bio"
            name="bio"
            rows={3}
            maxLength={280}
            defaultValue={bio ?? ""}
            className={`${studioInput} min-h-[6rem]`}
          />
          <p className={studioHelp}>Max 280 characters.</p>
        </div>
        <div>
          <label htmlFor="settings-country" className={studioLabel}>
            Country code{" "}
            <span className="normal-case tracking-normal text-slate-mid">(optional, ISO alpha-2)</span>
          </label>
          <input
            id="settings-country"
            name="country_code"
            type="text"
            maxLength={2}
            defaultValue={countryCode ?? ""}
            placeholder="IN"
            autoComplete="country"
            className={`${studioInput} uppercase`}
          />
          <p className={studioHelp}>Example: IN. Not a national circuit or zone label.</p>
        </div>
        <div>
          <button type="submit" disabled={pending} className={studioPrimaryBtn}>
            {pending ? "Saving…" : "Save profile details"}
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
      <p className={`mt-4 ${studioBody}`}>
        Avatar upload is in the panel below — large preview with clear upload and remove actions.
      </p>
    </section>
  );
}
