import type { Route } from "next";
import Link from "next/link";
import type { DashboardSectionId } from "@/features/player-profile/domain/dashboard-sections";
import type { ProfileCompleteness } from "@/features/player-profile/server/completeness";
import type { ManagedTeam } from "@/features/teams/domain/workspace";
import type { PublicTeamCard } from "@/features/teams/domain/team-directory";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import type { PublicPlayerCard } from "@/features/player-profile/domain/directory";
import type { ToolDefinition } from "@/features/tools/catalog";

const panel =
  "rounded-[4px] border border-arena-line bg-arena-900 p-4 text-paper sm:p-5";
const heading =
  "font-display text-base font-bold tracking-tight text-paper uppercase sm:text-lg";
const muted = "text-sm text-slate-light";
const linkBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-arena-line px-4 text-sm font-semibold text-paper transition-colors hover:bg-arena-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";
const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-accent-600 px-4 text-sm font-semibold text-paper transition-colors hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";
const rowLink =
  "flex min-h-[44px] items-center justify-between gap-3 border-b border-arena-line py-3 text-sm last:border-b-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

export type SectionLoadState = "ok" | "error";

export interface DashboardCardData {
  teams: ManagedTeam[];
  teamsState: SectionLoadState;
  tournaments: PublicTournamentCard[];
  tournamentsState: SectionLoadState;
  recruitingTeams: PublicTeamCard[];
  recruitingState: SectionLoadState;
  players: PublicPlayerCard[];
  playersState: SectionLoadState;
  tools: ReadonlyArray<ToolDefinition>;
  completeness: ProfileCompleteness;
  isDiscoverable: boolean;
  handle: string;
  ownershipLabel: string;
  bgmiIgn: string | null;
}

function EmptyBlock({
  message,
  href,
  label,
}: {
  message: string;
  href: Route;
  label: string;
}) {
  return (
    <div className="mt-3">
      <p className={muted}>{message}</p>
      <p className="mt-3">
        <Link href={href} className={linkBtn}>
          {label}
        </Link>
      </p>
    </div>
  );
}

function ErrorBlock({ message, href, label }: { message: string; href: Route; label: string }) {
  return (
    <div className="mt-3" role="alert">
      <p className="text-sm text-danger">{message}</p>
      <p className="mt-3">
        <Link href={href} className={linkBtn}>
          {label}
        </Link>
      </p>
    </div>
  );
}

function MyTeamsCard({ data }: { data: DashboardCardData }) {
  return (
    <section aria-labelledby="dash-my-teams" className={panel}>
      <h2 id="dash-my-teams" className={heading}>
        My teams
      </h2>
      <p className={`mt-1 ${muted}`}>
        Opens only teams you already belong to. Preferences never create membership.
      </p>
      {data.teamsState === "error" ? (
        <ErrorBlock
          message="Could not load your teams right now."
          href={"/workspace/teams" as Route}
          label="Open team workspace"
        />
      ) : data.teams.length === 0 ? (
        <EmptyBlock
          message="You are not on a FRAGIX team yet."
          href={"/workspace/teams" as Route}
          label="Open team workspace"
        />
      ) : (
        <ul className="mt-3">
          {data.teams.slice(0, 4).map((team) => (
            <li key={team.id}>
              <Link
                href={`/workspace/teams/${team.id}` as Route}
                className={`${rowLink} text-paper hover:text-accent-300`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{team.name}</span>
                  <span className="block text-xs text-slate-light">
                    {team.game_key.toUpperCase()} · {team.role}
                    {team.recruiting ? " · Recruiting" : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold tracking-wide uppercase">
                  Open
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 flex flex-wrap gap-2">
        <Link href={"/workspace/teams" as Route} className={primaryBtn}>
          Team workspace
          {data.teams.length > 0 ? ` · ${data.teams.length}` : ""}
        </Link>
        <Link href={"/teams/new" as Route} className={linkBtn}>
          Create a team
        </Link>
      </p>
    </section>
  );
}

function TournamentsCard({ data }: { data: DashboardCardData }) {
  return (
    <section aria-labelledby="dash-tournaments" className={panel}>
      <h2 id="dash-tournaments" className={heading}>
        Published tournaments
      </h2>
      <p className={`mt-1 ${muted}`}>Live listings from the FRAGIX tournament directory.</p>
      {data.tournamentsState === "error" ? (
        <ErrorBlock
          message="Could not load tournaments right now."
          href={"/tournaments" as Route}
          label="Browse tournaments"
        />
      ) : data.tournaments.length === 0 ? (
        <EmptyBlock
          message="No published tournaments are listed right now."
          href={"/tournaments" as Route}
          label="Browse tournaments"
        />
      ) : (
        <ul className="mt-3">
          {data.tournaments.slice(0, 4).map((t) => (
            <li key={t.slug}>
              <Link
                href={`/tournaments/${t.slug}` as Route}
                className={`${rowLink} text-paper hover:text-accent-300`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{t.title}</span>
                  <span className="block text-xs text-slate-light">
                    {t.game_key.toUpperCase()} · {t.status.replaceAll("_", " ")}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold tracking-wide uppercase">
                  View
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4">
        <Link href={"/tournaments" as Route} className={primaryBtn}>
          Discover tournaments
        </Link>
      </p>
    </section>
  );
}

function RecruitingTeamsCard({ data }: { data: DashboardCardData }) {
  return (
    <section aria-labelledby="dash-recruiting" className={panel}>
      <h2 id="dash-recruiting" className={heading}>
        Recruiting teams
      </h2>
      <p className={`mt-1 ${muted}`}>
        Public teams currently marked as recruiting. Joining still requires an invitation or
        approved path — this card does not send requests.
      </p>
      {data.recruitingState === "error" ? (
        <ErrorBlock
          message="Could not load recruiting teams right now."
          href={"/teams?recruiting=1" as Route}
          label="Browse recruiting teams"
        />
      ) : data.recruitingTeams.length === 0 ? (
        <EmptyBlock
          message="No public recruiting teams are listed right now."
          href={"/teams?recruiting=1" as Route}
          label="Browse recruiting teams"
        />
      ) : (
        <ul className="mt-3">
          {data.recruitingTeams.slice(0, 4).map((team) => (
            <li key={team.id}>
              <Link
                href={`/teams/${team.slug}` as Route}
                className={`${rowLink} text-paper hover:text-accent-300`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{team.name}</span>
                  <span className="block text-xs text-slate-light">
                    {team.game_key.toUpperCase()} · {team.member_count} members
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold tracking-wide uppercase">
                  View
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 flex flex-wrap gap-2">
        <Link href={"/teams?recruiting=1" as Route} className={primaryBtn}>
          Browse recruiting teams
        </Link>
        <Link href={"/teams" as Route} className={linkBtn}>
          Full team directory
        </Link>
      </p>
    </section>
  );
}

function DiscoverPlayersCard({ data }: { data: DashboardCardData }) {
  return (
    <section aria-labelledby="dash-players" className={panel}>
      <h2 id="dash-players" className={heading}>
        Discover players
      </h2>
      <p className={`mt-1 ${muted}`}>
        Players who opted into public discovery with a complete, ownership-eligible profile.
      </p>
      {data.playersState === "error" ? (
        <ErrorBlock
          message="Could not load player discovery right now."
          href={"/players" as Route}
          label="Discover players"
        />
      ) : data.players.length === 0 ? (
        <EmptyBlock
          message="No discoverable players are listed right now."
          href={"/players" as Route}
          label="Discover players"
        />
      ) : (
        <ul className="mt-3">
          {data.players.slice(0, 4).map((player) => (
            <li key={`${player.handle}-${player.game_key}`}>
              <Link
                href={`/players/${player.handle}` as Route}
                className={`${rowLink} text-paper hover:text-accent-300`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {player.display_name}
                  </span>
                  <span className="block break-all text-xs text-slate-light">
                    @{player.handle} · {player.game_name}
                    {player.primary_role ? ` · ${player.primary_role}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold tracking-wide uppercase">
                  View
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4">
        <Link href={"/players" as Route} className={primaryBtn}>
          Discover players
        </Link>
      </p>
    </section>
  );
}

function ToolsCard({ data }: { data: DashboardCardData }) {
  const available = data.tools.filter((t) => t.availability === "available");
  return (
    <section aria-labelledby="dash-tools" className={panel}>
      <h2 id="dash-tools" className={heading}>
        Competitive tools
      </h2>
      <p className={`mt-1 ${muted}`}>
        Local planning tools from the FRAGIX catalogue — not rankings or verification.
      </p>
      {available.length === 0 ? (
        <EmptyBlock
          message="No tools are available in the catalogue right now."
          href={"/tools" as Route}
          label="Open tools"
        />
      ) : (
        <ul className="mt-3">
          {available.slice(0, 4).map((tool) => (
            <li key={tool.slug}>
              <Link
                href={`/tools/${tool.slug}` as Route}
                className={`${rowLink} text-paper hover:text-accent-300`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{tool.name}</span>
                  <span className="block text-xs text-slate-light">{tool.tagline}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold tracking-wide uppercase">
                  Open
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4">
        <Link href={"/tools" as Route} className={primaryBtn}>
          All competitive tools
        </Link>
      </p>
    </section>
  );
}

function ProfileReadinessCard({ data }: { data: DashboardCardData }) {
  return (
    <section aria-labelledby="dash-readiness" className={panel}>
      <h2 id="dash-readiness" className={heading}>
        Profile readiness
      </h2>
      <p className={`mt-1 ${muted}`}>
        Completeness and discoverability stay independent from how you play preferences.
      </p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3">
          <dt className="text-[11px] tracking-wide text-slate-light uppercase">Profile</dt>
          <dd
            className={`mt-1 text-sm font-semibold ${data.completeness.complete ? "text-success" : "text-warning"}`}
          >
            {data.completeness.complete ? "Complete" : "Needs attention"}
          </dd>
        </div>
        <div className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3">
          <dt className="text-[11px] tracking-wide text-slate-light uppercase">Discovery</dt>
          <dd className="mt-1 text-sm font-semibold text-paper">
            {data.isDiscoverable ? "Opted in" : "Not discoverable"}
          </dd>
        </div>
        <div className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3">
          <dt className="text-[11px] tracking-wide text-slate-light uppercase">BGMI identity</dt>
          <dd className="mt-1 text-sm font-semibold break-words text-paper">
            {data.bgmiIgn ? `IGN saved · ${data.bgmiIgn}` : "No BGMI game profile yet"}
          </dd>
        </div>
        <div className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3">
          <dt className="text-[11px] tracking-wide text-slate-light uppercase">Ownership</dt>
          <dd className="mt-1 text-sm font-semibold break-words text-paper">
            {data.ownershipLabel}
          </dd>
        </div>
      </dl>
      <p className="mt-4 flex flex-wrap gap-2">
        <Link href={"/settings/profile" as Route} className={primaryBtn}>
          Edit profile
        </Link>
        {data.isDiscoverable ? (
          <Link href={`/players/${data.handle}` as Route} className={linkBtn}>
            View public profile
          </Link>
        ) : (
          <Link href={"/settings/profile#studio-discovery" as Route} className={linkBtn}>
            Review discovery settings
          </Link>
        )}
      </p>
    </section>
  );
}

export function DashboardSectionCard({
  id,
  data,
}: {
  id: DashboardSectionId;
  data: DashboardCardData;
}) {
  switch (id) {
    case "my_teams":
      return <MyTeamsCard data={data} />;
    case "tournaments":
      return <TournamentsCard data={data} />;
    case "recruiting_teams":
      return <RecruitingTeamsCard data={data} />;
    case "discover_players":
      return <DiscoverPlayersCard data={data} />;
    case "tools":
      return <ToolsCard data={data} />;
    case "profile_readiness":
      return <ProfileReadinessCard data={data} />;
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }
}

export function AllRoutesNav({ teamCount }: { teamCount: number }) {
  return (
    <section aria-labelledby="dash-all-routes" className="mt-8">
      <h2 id="dash-all-routes" className="text-sm font-bold tracking-wide text-paper uppercase">
        All player destinations
      </h2>
      <p className={`mt-1 ${muted}`}>
        Intent only changes recommendation order. Every route below stays available.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {(
          [
            ["/settings/profile", "Edit profile"],
            ["/workspace/player/rewards", "Collectibles rewards"],
            ["/workspace/teams", `Team workspace${teamCount > 0 ? ` · ${teamCount}` : ""}`],
            ["/teams", "Discover teams"],
            ["/players", "Discover players"],
            ["/tournaments", "Discover tournaments"],
            ["/tools", "Competitive tools"],
          ] as const
        ).map(([href, label]) => (
          <li key={href}>
            <Link href={href as Route} className={`${linkBtn} w-full justify-start`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
