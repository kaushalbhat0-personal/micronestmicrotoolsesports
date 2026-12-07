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
import { listManagedTeams } from "@/features/teams/server/workspace";
import { createClient } from "@/lib/supabase/server";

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
  if (status.status === "approved" && !status.identity_mismatch && status.live_id_matches_claim !== false) {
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
  const teams = await listManagedTeams(client).catch(() => []);
  const bgmi = games.find((game) => game.game_key === "bgmi") ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl overflow-x-clip px-4 py-10 sm:px-6">
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">Player home</p>
      <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
        {profile.display_name}
      </h1>
      <p className="mt-2 text-sm break-all text-slate-600">@{profile.handle}</p>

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
