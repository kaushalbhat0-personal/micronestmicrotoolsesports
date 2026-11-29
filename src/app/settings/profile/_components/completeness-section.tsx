import type { ProfileCompletenessMissing } from "@/features/player-profile/server/completeness";
import {
  studioHeading,
  studioMuted,
  studioPanel,
} from "./studio/classes";

const MISSING_COPY: Record<ProfileCompletenessMissing, string> = {
  handle: "Add a handle.",
  display_name: "Add a display name.",
  avatar_or_bio: "Add an avatar or a bio.",
  game_profile: "Add at least one game profile.",
};

// Derived completeness (D-G1-08 / P15-M2B.1). Same rule as the SQL helper
// player_profile_is_complete. Not a verification or trust badge.
// P17: primary UI lives in IdentityHeader; this section remains available.
export function CompletenessSection({
  complete,
  missing,
}: {
  complete: boolean;
  missing: ProfileCompletenessMissing[];
}) {
  return (
    <section
      aria-labelledby="completeness-heading"
      className={studioPanel}
    >
      <h2 id="completeness-heading" className={studioHeading}>
        Complete your profile
      </h2>
      <p className="mt-2 text-sm text-paper">
        Status: <strong>{complete ? "Complete" : "Incomplete"}</strong>
      </p>
      {complete ? (
        <p className={`mt-1 ${studioMuted}`}>
          Required fields are present (handle, display name, avatar or bio, and at least one game
          profile). Completing your profile is not verification — enable discovery separately if you
          want to appear in player discovery.
        </p>
      ) : (
        <>
          <p className={`mt-1 ${studioMuted}`}>
            Finish these items before you can enable player discovery:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-light">
            {missing.map((item) => (
              <li key={item}>{MISSING_COPY[item]}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
