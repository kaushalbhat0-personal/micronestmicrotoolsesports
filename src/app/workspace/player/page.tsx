import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import {
  getMyBgmiOwnershipCaseStatus,
} from "@/features/player-profile/server/bgmi-ownership";
import { getProfileCompleteness } from "@/features/player-profile/server/completeness";
import { getOwnGameProfiles } from "@/features/player-profile/server/game-profile";
import { getOwnProfile } from "@/features/player-profile/server/player-profile";
import { searchDirectory } from "@/features/player-profile/server/directory-reader";
import {
  PLAYER_KIND_LABELS,
  TEAM_SITUATION_LABELS,
  intentIsUnset,
} from "@/features/player-profile/domain/player-intent";
import {
  dashboardIntroCopy,
  orderPlayerDashboardSections,
  shouldPersonalizeDashboard,
} from "@/features/player-profile/domain/dashboard-sections";
import { listManagedTeams } from "@/features/teams/server/workspace";
import { searchTeams } from "@/features/teams/server/team-directory-reader";
import { searchTournaments } from "@/features/tournaments/server/tournament-reader";
import { TOOL_REGISTRY } from "@/features/tools/catalog";
import { createClient } from "@/lib/supabase/server";
import { IntentPrompt, IntentSetBadge } from "./_components/intent-prompt";
import {
  AllRoutesNav,
  DashboardSectionCard,
  type DashboardCardData,
  type SectionLoadState,
} from "./_components/dashboard-cards";

export const metadata: Metadata = {
  title: "Player home",
  description: "Player identity, discovery status, teams and competitive tools.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function ownershipLabel(
  status: Awaited<ReturnType<typeof getMyBgmiOwnershipCaseStatus>>,
): string {
  if (status === null) {
    return "Not submitted";
  }
  if (
    status.status === "approved" &&
    !status.identity_mismatch &&
    status.live_id_matches_claim !== false
  ) {
    return "Ownership evidence reviewed";
  }
  if (status.status === "pending_review") {
    return "Pending review";
  }
  if (status.status === "rejected") {
    return "Rejected — submit again from profile settings";
  }
  if (status.status === "id_mismatch") {
    return "Player ID mismatch — review required";
  }
  if (status.status === "draft") {
    return "Draft in progress";
  }
  if (status.status === "withdrawn") {
    return "Withdrawn";
  }
  return status.status;
}

async function loadSection<T>(
  promise: Promise<T>,
  fallback: T,
): Promise<{ value: T; state: SectionLoadState }> {
  try {
    return { value: await promise, state: "ok" };
  } catch {
    return { value: fallback, state: "error" };
  }
}

export default async function PlayerHomePage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (user === null) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          Player home
        </h1>
        <p className="mt-3 text-sm text-slate-600">Sign in to open your player home.</p>
        <p className="mt-4">
          <Link
            href={"/login?next=/workspace/player" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Log in
          </Link>
        </p>
      </div>
    );
  }

  const capabilities = await resolveAccountCapabilities(client);
  if (capabilities === null) {
    redirect("/login?next=/workspace/player" as Route);
  }
  if (
    capabilities.hasOrganiserMembership &&
    !capabilities.hasPlayerProfile &&
    capabilities.managedTeamCount === 0
  ) {
    redirect("/workspace/organizer" as Route);
  }
  if (!capabilities.hasPlayerProfile && capabilities.managedTeamCount === 0) {
    redirect("/onboarding/profile" as Route);
  }

  // Private intent comes only from getOwnProfile (owner session) — never public RPCs.
  const profile = await getOwnProfile(client).catch(() => null);
  if (profile === null) {
    redirect("/workspace/teams" as Route);
  }

  const games = await getOwnGameProfiles(client).catch(() => []);
  const completeness = getProfileCompleteness(
    {
      handle: profile.handle,
      displayName: profile.display_name,
      avatarPath: profile.avatar_path,
      bio: profile.bio,
    },
    games.length,
  );
  const ownership = await getMyBgmiOwnershipCaseStatus(client).catch(() => null);
  const teamsResult = await loadSection(listManagedTeams(client), []);
  const teams = teamsResult.value;
  const bgmi = games.find((game) => game.game_key === "bgmi") ?? null;

  const personalize = shouldPersonalizeDashboard(profile);
  const orderContext = {
    player_kind: profile.player_kind,
    team_situation: profile.team_situation,
    hasManagedTeams: teams.length > 0,
  };
  const intro = dashboardIntroCopy(orderContext);

  // Unset intent: preserve the existing generic dashboard + non-blocking prompt.
  if (!personalize) {
    return (
      <div className="mx-auto w-full max-w-5xl overflow-x-clip px-4 py-10 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Player home
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          {profile.display_name}
        </h1>
        <p className="mt-2 text-sm break-all text-slate-600">@{profile.handle}</p>

        {intentIsUnset(profile) ? <IntentPrompt userId={profile.user_id} /> : null}

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="border border-slate-200 p-4">
            <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
              Profile completion
            </dt>
            <dd className="mt-2 text-sm font-semibold text-slate-900">
              {completeness.complete ? "Complete" : "Needs attention"}
            </dd>
          </div>
          <div className="border border-slate-200 p-4">
            <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
              Discoverability
            </dt>
            <dd className="mt-2 text-sm font-semibold text-slate-900">
              {profile.is_discoverable ? "Opted in" : "Not discoverable"}
            </dd>
          </div>
          <div className="border border-slate-200 p-4">
            <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
              BGMI identity
            </dt>
            <dd className="mt-2 text-sm font-semibold break-words text-slate-900">
              {bgmi ? `IGN saved · ${bgmi.ign}` : "No BGMI game profile yet"}
            </dd>
          </div>
          <div className="border border-slate-200 p-4">
            <dt className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
              Ownership review
            </dt>
            <dd className="mt-2 text-sm font-semibold break-words text-slate-900">
              {ownershipLabel(ownership)}
            </dd>
          </div>
        </dl>

        <section aria-labelledby="player-home-actions" className="mt-8">
          <h2 id="player-home-actions" className="text-sm font-bold tracking-wide uppercase">
            Continue
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            <li>
              <Link
                href={"/settings/profile" as Route}
                className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
              >
                Edit profile
              </Link>
            </li>
            <li>
              {profile.is_discoverable ? (
                <Link
                  href={`/players/${profile.handle}` as Route}
                  className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
                >
                  View public profile
                </Link>
              ) : (
                <Link
                  href={"/settings/profile#studio-discovery" as Route}
                  className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
                >
                  Review discovery settings
                </Link>
              )}
            </li>
            <li>
              <Link
                href={"/workspace/teams" as Route}
                className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
              >
                Team workspace{teams.length > 0 ? ` · ${teams.length}` : ""}
              </Link>
            </li>
            <li>
              <Link
                href={"/teams" as Route}
                className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
              >
                Discover teams
              </Link>
            </li>
            <li>
              <Link
                href={"/tournaments" as Route}
                className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
              >
                Discover tournaments
              </Link>
            </li>
            <li>
              <Link
                href={"/tools" as Route}
                className="flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100"
              >
                Competitive tools
              </Link>
            </li>
          </ul>
        </section>
      </div>
    );
  }

  // Personalized: fetch real directory slices in parallel (failures → empty + error state).
  const [tournamentsResult, recruitingResult, playersResult] = await Promise.all([
    loadSection(searchTournaments(client, { limit: 6 }), []),
    // Prefer server recruiting filter (P29.3-D). Falls back gracefully if the
    // production RPC has not yet received the migration draft.
    loadSection(
      searchTeams(client, { game: "bgmi", limit: 6, recruiting: true }),
      [],
    ),
    loadSection(searchDirectory(client, { game: "bgmi", limit: 6 }), []),
  ]);

  let recruitingTeams = recruitingResult.value.slice(0, 4);
  let recruitingState = recruitingResult.state;
  if (recruitingState === "error") {
    const fallback = await loadSection(
      searchTeams(client, { game: "bgmi", limit: 12 }),
      [],
    );
    recruitingTeams = fallback.value
      .filter((team) => team.recruiting)
      .slice(0, 4);
    recruitingState = fallback.state;
  }

  const cardData: DashboardCardData = {
    teams,
    teamsState: teamsResult.state,
    tournaments: tournamentsResult.value.slice(0, 4),
    tournamentsState: tournamentsResult.state,
    recruitingTeams,
    recruitingState,
    players: playersResult.value.slice(0, 4),
    playersState: playersResult.state,
    tools: TOOL_REGISTRY,
    completeness,
    isDiscoverable: profile.is_discoverable,
    handle: profile.handle,
    ownershipLabel: ownershipLabel(ownership),
    bgmiIgn: bgmi?.ign ?? null,
  };

  const sectionOrder = orderPlayerDashboardSections(orderContext);

  return (
    <div className="min-h-[70vh] overflow-x-clip bg-arena-950 text-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          {intro.eyebrow}
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          {profile.display_name}
        </h1>
        <p className="mt-2 text-sm break-all text-slate-light">@{profile.handle}</p>
        <p className="mt-3 max-w-2xl text-sm text-slate-light">{intro.lede}</p>

        <IntentSetBadge
          playerKindLabel={
            profile.player_kind !== null
              ? PLAYER_KIND_LABELS[profile.player_kind]
              : null
          }
          teamSituationLabel={
            profile.team_situation !== null
              ? TEAM_SITUATION_LABELS[profile.team_situation]
              : null
          }
        />

        <div className="mt-8 grid gap-4">
          {sectionOrder.map((id) => (
            <DashboardSectionCard key={id} id={id} data={cardData} />
          ))}
        </div>

        <AllRoutesNav teamCount={teams.length} />
      </div>
    </div>
  );
}
