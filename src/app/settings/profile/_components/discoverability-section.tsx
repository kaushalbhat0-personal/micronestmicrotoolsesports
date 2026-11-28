"use client";

import { useActionState } from "react";
import type { ProfileCompletenessMissing } from "@/features/player-profile/server/completeness";
import {
  setDiscoverabilityAction,
  type SettingsActionState,
} from "../actions";
import {
  studioHeading,
  studioMuted,
  studioPanel,
  studioPrimaryBtn,
  studioSecondaryBtn,
  studioStatusErr,
  studioStatusOk,
} from "./studio/classes";

const initialState: SettingsActionState = { ok: false, message: "" };

const MISSING_COPY: Record<ProfileCompletenessMissing, string> = {
  handle: "Add a handle.",
  display_name: "Add a display name.",
  avatar_or_bio: "Add an avatar or a bio.",
  game_profile: "Add at least one game profile.",
};

export function DiscoverabilitySection({
  isDiscoverable,
  profileComplete,
  missing,
  ownershipApproved = false,
}: {
  isDiscoverable: boolean;
  profileComplete: boolean;
  missing: ProfileCompletenessMissing[];
  /** Approved ownership with matching ID — display only; does not change consent storage. */
  ownershipApproved?: boolean | undefined;
}) {
  const [state, action, pending] = useActionState(setDiscoverabilityAction, initialState);
  const canEnable = profileComplete && !isDiscoverable;

  return (
    <section
      id="studio-discovery"
      aria-labelledby="discoverability-heading"
      className={studioPanel}
    >
      <h2 id="discoverability-heading" className={studioHeading}>
        Player discovery
      </h2>
      <p className={`mt-2 ${studioMuted}`}>
        Your profile link and player card can be shared without ownership review. Appearing in the
        public player directory requires a complete profile, your consent and approved BGMI
        ownership.
      </p>
      <p className={`mt-3 ${studioMuted}`}>
        Consent is never erased when review is missing, rejected, or invalidated. You can turn
        consent off at any time.
      </p>

      <ul className="mt-5 grid gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3" aria-label="Discovery eligibility">
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">Profile</p>
          <p className={`mt-1 font-semibold ${profileComplete ? "text-success" : "text-warning"}`}>
            {profileComplete ? "Complete" : "Incomplete"}
          </p>
        </li>
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">Consent</p>
          <p className={`mt-1 font-semibold ${isDiscoverable ? "text-success" : "text-steel-100"}`}>
            {isDiscoverable ? "Opted in" : "Opted out"}
          </p>
        </li>
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">Ownership</p>
          <p
            className={`mt-1 font-semibold ${ownershipApproved ? "text-success" : "text-warning"}`}
          >
            {ownershipApproved ? "Approved" : "Not approved yet"}
          </p>
        </li>
      </ul>

      {!profileComplete ? (
        <div className="mt-4 rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm text-steel-100">
          <p className="font-medium text-paper">Finish completeness before enabling discovery.</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-light">
            {missing.map((item) => (
              <li key={item}>{MISSING_COPY[item]}</li>
            ))}
          </ul>
          {isDiscoverable ? (
            <p className="mt-2 text-slate-light">
              Consent is still saved as opted in, but you will not appear in public discovery until
              missing items are fixed.
            </p>
          ) : null}
        </div>
      ) : null}

      <p className={`mt-4 ${studioMuted}`}>
        Registry listing also needs approved ownership with a matching Player ID. Master consent and
        per-game visibility must both be on for a game to appear publicly.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <form action={action}>
          <input type="hidden" name="is_discoverable" value="true" />
          <button
            type="submit"
            disabled={pending || !canEnable}
            aria-disabled={!canEnable}
            className={studioPrimaryBtn}
          >
            Enable discoverability
          </button>
        </form>
        <form action={action}>
          <input type="hidden" name="is_discoverable" value="false" />
          <button
            type="submit"
            disabled={pending || !isDiscoverable}
            className={studioSecondaryBtn}
          >
            Disable discoverability
          </button>
        </form>
      </div>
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
