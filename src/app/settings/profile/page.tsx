import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { listManagedOrganizers } from "@/features/organizers/server/organizer-workspace";
import { getOwnProfile } from "@/features/player-profile/server/player-profile";
import { getOwnGameProfiles } from "@/features/player-profile/server/game-profile";
import { getHandleChangeState } from "@/features/player-profile/server/handle";
import { getProfileCompleteness } from "@/features/player-profile/server/completeness";
import { AVATAR_BUCKET } from "@/features/player-profile/schemas/avatar";
import { createClient } from "@/lib/supabase/server";
import { getGameByKey } from "@/lib/game-catalog/catalog";
import type { PlayerShareInput } from "@/features/player-profile/share/player-card-model";
import { DiscoverabilitySection } from "./_components/discoverability-section";
import { GameVisibilitySection } from "./_components/game-visibility-section";
import { HandleSection } from "./_components/handle-section";
import { DangerZoneSection } from "./_components/danger-zone-section";
import { ProfileDetailsSection } from "./_components/profile-details-section";
import { GameDetailsSection } from "./_components/game-details-section";
import { BgmiPlayerIdSection } from "./_components/bgmi-player-id-section";
import { BgmiOwnershipVerificationSection } from "./_components/bgmi-ownership-verification-section";
import { AvatarSection } from "./_components/avatar-section";
import { IdentityHeader } from "./_components/studio/identity-header";
import { LiveCardPreview } from "./_components/studio/live-card-preview";
import {
  StudioAccordionSection,
  StudioFormAccordion,
} from "./_components/studio/form-accordion";
import {
  getMyBgmiOwnershipCaseStatus,
  listMyBgmiOwnershipEvidenceSummary,
} from "@/features/player-profile/server/bgmi-ownership";

export const metadata: Metadata = {
  title: "Account & identity",
  description: "Manage your FRAGIX organiser and player identities.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function ownershipApprovedForDiscovery(
  status: Awaited<ReturnType<typeof getMyBgmiOwnershipCaseStatus>>,
): boolean {
  if (status === null || status.status !== "approved") {
    return false;
  }
  if (status.identity_mismatch) {
    return false;
  }
  if (status.live_id_matches_claim === false) {
    return false;
  }
  return true;
}

function buildStudioShareInput(args: {
  displayName: string;
  handle: string;
  avatarUrl: string | null;
  countryCode: string | null;
  gameKey: string;
  ign: string;
  primaryRole: string | null;
  regionCode: string | null;
  playModes: ReadonlyArray<string>;
  availability: ReadonlyArray<string>;
}): PlayerShareInput {
  const game = getGameByKey(args.gameKey);
  return {
    display_name: args.displayName,
    ign: args.ign,
    handle: args.handle,
    avatar_url: args.avatarUrl,
    game_name: game?.shortName ?? args.gameKey.toUpperCase(),
    primary_role: args.primaryRole,
    region_code: args.regionCode,
    country_code: args.countryCode,
    play_modes: [...args.playModes],
    availability: [...args.availability],
    profileUrl: `/players/${args.handle}`,
  };
}

// Owner settings (G1-7 / P15-M2B.1 / P17 Identity Studio). Thin orchestration only.
export default async function ProfileSettingsPage() {
  const client = await createClient();

  let profile: Awaited<ReturnType<typeof getOwnProfile>>;
  try {
    profile = await getOwnProfile(client);
  } catch {
    return (
      <div className="bg-arena-950 text-paper">
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-3xl font-bold tracking-tight uppercase">
            Your player identity
          </h1>
          <p className="mt-3 text-sm text-slate-light">
            Sign in to manage your player identity studio.
          </p>
        </div>
      </div>
    );
  }

  if (profile === null) {
    const capabilities = await resolveAccountCapabilities(client);
    const isOrganiserOnly =
      capabilities !== null &&
      capabilities.hasOrganiserMembership &&
      !capabilities.hasPlayerProfile;

    if (isOrganiserOnly) {
      const organisers = await listManagedOrganizers(client).catch(() => []);
      return (
        <div className="bg-arena-950 text-paper">
          <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
            <p className="text-xs font-bold tracking-[0.18em] text-accent-400 uppercase">
              Organiser account
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight uppercase">
              Your organiser identity
            </h1>
            <p className="mt-3 text-sm text-slate-light">
              You run organiser workspaces on FRAGIX. A player profile is optional — only create
              one if you also want to compete or join teams as a player.
            </p>

            <section
              aria-labelledby="organiser-identities-heading"
              className="mt-8 rounded-none border border-white/15 bg-white/5 p-4 sm:p-5"
            >
              <h2
                id="organiser-identities-heading"
                className="text-sm font-semibold tracking-wide text-paper uppercase"
              >
                Organiser workspaces
              </h2>
              <ul className="mt-3 grid gap-3">
                {organisers.map((org) => (
                  <li key={org.id} className="text-sm text-slate-light">
                    <span className="font-semibold text-paper">{org.name}</span>
                    <span className="text-slate-400">
                      {" "}
                      · @{org.slug} · {org.role}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4">
                <Link
                  href={"/workspace/organizer" as Route}
                  className="inline-flex min-h-[44px] items-center border border-white/25 px-4 text-sm font-bold tracking-wide text-paper uppercase hover:bg-white/10"
                >
                  Open organiser workspace
                </Link>
              </p>
            </section>

            <section
              aria-labelledby="activate-player-heading"
              className="mt-8 rounded-none border border-white/15 bg-white/5 p-4 sm:p-5"
            >
              <h2
                id="activate-player-heading"
                className="text-sm font-semibold tracking-wide text-paper uppercase"
              >
                Optional player identity
              </h2>
              <p className="mt-2 text-sm text-slate-light">
                Activating a player profile does not replace your organiser ownership. Team
                membership still requires a FRAGIX player profile for every participant.
              </p>
              <p className="mt-4">
                <Link
                  href={"/onboarding/profile" as Route}
                  className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-paper uppercase hover:bg-accent-700"
                >
                  Activate player identity
                </Link>
              </p>
            </section>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-arena-950 text-paper">
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-3xl font-bold tracking-tight uppercase">
            Your player identity
          </h1>
          <p className="mt-3 text-sm text-slate-light">
            You do not have a player profile yet. Create one to manage discoverability, handle and
            deletion settings.
          </p>
          <p className="mt-4">
            <Link
              href={"/onboarding/profile" as Route}
              className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-paper uppercase hover:bg-accent-700"
            >
              Complete your profile
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const games = await getOwnGameProfiles(client).catch(() => []);
  const handleState = await getHandleChangeState(client).catch(() => ({
    handle: profile.handle,
    handleChangedAt: null as string | null,
    nextEligibleAt: null as string | null,
  }));
  const completeness = getProfileCompleteness(
    {
      handle: profile.handle,
      displayName: profile.display_name,
      avatarPath: profile.avatar_path,
      bio: profile.bio,
    },
    games.length,
  );

  const avatarPublicUrl =
    profile.avatar_path !== null && profile.avatar_path.length > 0
      ? client.storage.from(AVATAR_BUCKET).getPublicUrl(profile.avatar_path).data.publicUrl
      : null;

  const bgmiGame = games.find((g) => g.game_key === "bgmi") ?? null;
  const ownershipCase = await getMyBgmiOwnershipCaseStatus(client).catch(() => null);
  const ownershipEvidence =
    ownershipCase !== null && ownershipCase.status === "draft"
      ? await listMyBgmiOwnershipEvidenceSummary(client, ownershipCase.id).catch(() => [])
      : [];
  const ownershipApproved = ownershipApprovedForDiscovery(ownershipCase);
  const ownershipReviewedBadge = ownershipApproved;

  const previewGame = bgmiGame ?? games[0] ?? null;
  const shareInput =
    previewGame !== null
      ? buildStudioShareInput({
          displayName: profile.display_name,
          handle: profile.handle,
          avatarUrl: avatarPublicUrl,
          countryCode: profile.country_code,
          gameKey: previewGame.game_key,
          ign: previewGame.ign,
          primaryRole: previewGame.primary_role,
          regionCode: previewGame.region_code,
          playModes: previewGame.play_modes,
          availability: previewGame.availability,
        })
      : buildStudioShareInput({
          displayName: profile.display_name,
          handle: profile.handle,
          avatarUrl: avatarPublicUrl,
          countryCode: profile.country_code,
          gameKey: "bgmi",
          ign: "Add IGN",
          primaryRole: null,
          regionCode: null,
          playModes: [],
          availability: [],
        });

  return (
    <div className="identity-studio min-h-[70vh] min-w-0 overflow-x-clip bg-arena-950 text-paper">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <IdentityHeader
          displayName={profile.display_name}
          handle={profile.handle}
          countryCode={profile.country_code}
          avatarPublicUrl={avatarPublicUrl}
          complete={completeness.complete}
          missing={completeness.missing}
        />

        {/* Mobile only: collapsible preview. Tablet+ uses the side column. */}
        <div className="mt-4 md:hidden">
          <LiveCardPreview
            input={shareInput}
            ownershipReviewed={ownershipReviewedBadge}
            collapsible
          />
        </div>

        {/*
          Accordion headings are the sole visible section navigation.
          Hash / deep-link open behavior lives in StudioFormAccordion.
          Tablet (md): deliberate two-column without sticky.
          Desktop (lg+ tall): sticky preview via .studio-preview-dock.
        */}
        <div className="mt-4 grid gap-6 md:mt-6 md:grid-cols-[minmax(0,1.45fr)_minmax(15rem,0.9fr)] md:items-start lg:grid-cols-[minmax(0,1.55fr)_minmax(18rem,0.9fr)]">
          <div className="min-w-0">
            <StudioFormAccordion>
              <StudioAccordionSection id="studio-personal" title="Identity">
                <ProfileDetailsSection
                  displayName={profile.display_name}
                  bio={profile.bio}
                  countryCode={profile.country_code}
                />
                <AvatarSection
                  avatarPublicUrl={avatarPublicUrl}
                  hasAvatar={profile.avatar_path !== null && profile.avatar_path.length > 0}
                />
              </StudioAccordionSection>

              <StudioAccordionSection id="studio-game" title="Game">
                {games.map((game) => (
                  <div key={game.game_key} className="space-y-6">
                    <GameDetailsSection
                      game={{
                        game_key: game.game_key,
                        ign: game.ign,
                        primary_role: game.primary_role,
                        region_code: game.region_code,
                        play_modes: game.play_modes,
                        availability: game.availability,
                      }}
                    />
                    <BgmiPlayerIdSection gameKey={game.game_key} gameUserId={game.game_user_id} />
                  </div>
                ))}
              </StudioAccordionSection>

              <StudioAccordionSection id="studio-discovery" title="Discovery">
                <DiscoverabilitySection
                  isDiscoverable={profile.is_discoverable}
                  profileComplete={completeness.complete}
                  missing={completeness.missing}
                  ownershipApproved={ownershipApproved}
                />
                <GameVisibilitySection
                  games={games.map((g) => ({
                    game_key: g.game_key,
                    ign: g.ign,
                    is_visible: g.is_visible,
                  }))}
                  masterDiscoverable={profile.is_discoverable}
                />
              </StudioAccordionSection>

              <StudioAccordionSection id="bgmi-ownership-verification" title="Trust">
                {bgmiGame ? (
                  <BgmiOwnershipVerificationSection
                    gameUserId={bgmiGame.game_user_id}
                    caseStatus={ownershipCase}
                    evidence={ownershipEvidence}
                  />
                ) : (
                  <p className="rounded-[4px] border border-arena-line bg-arena-900 p-4 text-sm text-slate-light">
                    Add a BGMI game profile under Game before ownership evidence is available.
                  </p>
                )}
              </StudioAccordionSection>

              <StudioAccordionSection id="studio-account" title="Account">
                <HandleSection
                  handle={handleState.handle}
                  nextEligibleAt={handleState.nextEligibleAt}
                />
                <DangerZoneSection
                  handle={profile.handle}
                  games={games.map((g) => ({ game_key: g.game_key, ign: g.ign }))}
                />
              </StudioAccordionSection>
            </StudioFormAccordion>
          </div>

          <div className="hidden min-w-0 md:block">
            <LiveCardPreview
              input={shareInput}
              ownershipReviewed={ownershipReviewedBadge}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
