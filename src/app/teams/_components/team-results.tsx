import Link from "next/link";
import { TeamDirectoryValidationError } from "@/features/teams/domain/team-directory";
import { searchTeams } from "@/features/teams/server/team-directory-reader";
import { createClient } from "@/lib/supabase/server";
import { TeamCard } from "./team-card";
import { TeamsPagination } from "./teams-pagination";
import { TEAMS_PAGE_SIZE, toTeamSearchInput, type ParsedTeamsQuery } from "../_lib/query";

export async function TeamResults({ parsed }: { parsed: ParsedTeamsQuery }) {
  const client = await createClient();
  let cards: Awaited<ReturnType<typeof searchTeams>> = [];
  let hasMore = false;
  let readerError: "invalid" | "unavailable" | null = null;
  try {
    const rows = await searchTeams(client, toTeamSearchInput(parsed));
    hasMore = rows.length > TEAMS_PAGE_SIZE;
    cards = rows.slice(0, TEAMS_PAGE_SIZE);
  } catch (error) {
    readerError = error instanceof TeamDirectoryValidationError ? "invalid" : "unavailable";
  }

  const recruitingOnly = parsed.filters.recruitingOnly === true;
  const hasActiveFilters =
    parsed.filters.game !== undefined ||
    parsed.filters.region !== undefined ||
    parsed.filters.query !== undefined ||
    recruitingOnly;

  if (readerError === "invalid") {
    return (
      <div className="mt-6 border border-slate-deep/20 bg-paper p-6 text-center">
        <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
          No teams match
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          This filter combination is not available. Try different filters.
        </p>
        <Link
          href="/teams"
          className="mt-4 inline-flex min-h-[44px] items-center bg-arena-950 px-4 text-sm font-bold text-paper"
        >
          Reset filters
        </Link>
      </div>
    );
  }

  if (readerError === "unavailable") {
    return (
      <div
        role="alert"
        className="mt-6 border border-slate-deep/20 bg-paper p-6 text-center"
      >
        <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
          Team directory unavailable
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          Could not load the team directory. Please try again.
        </p>
        <Link
          href="/teams"
          className="mt-4 inline-flex min-h-[44px] items-center bg-arena-950 px-4 text-sm font-bold text-paper"
        >
          Try again
        </Link>
      </div>
    );
  }

  if (cards.length === 0) {
    const emptyTitle = recruitingOnly ? "No recruiting teams found" : "No teams found";
    const emptyBody = recruitingOnly
      ? "No public teams are currently marked as recruiting. Browse the full directory or clear the recruiting filter."
      : hasActiveFilters
        ? "No public teams match these filters. Try widening your search."
        : "No public teams are discoverable yet. Create a team to get started.";
    return (
      <div className="mt-6 border border-slate-deep/20 bg-paper p-6 text-center">
        <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
          {emptyTitle}
        </h2>
        <p className="mt-2 text-sm text-ink-600">{emptyBody}</p>
        <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {hasActiveFilters ? (
            <>
              <Link
                href="/teams"
                className="inline-flex min-h-[44px] items-center bg-arena-950 px-4 text-sm font-bold text-paper"
              >
                Full team directory
              </Link>
              {recruitingOnly ? (
                <Link
                  href="/teams"
                  className="inline-flex min-h-[44px] items-center border border-slate-deep/30 px-4 text-sm font-bold text-ink-900"
                >
                  Clear recruiting filter
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <Link
                href="/teams/new"
                className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold text-paper"
              >
                Create a team
              </Link>
              <Link
                href="/players"
                className="inline-flex min-h-[44px] items-center border border-slate-deep/30 px-4 text-sm font-bold text-ink-900"
              >
                Discover players
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p role="status" className="text-sm text-ink-600">
        Showing {cards.length} public {cards.length === 1 ? "team" : "teams"}
        {parsed.page > 1 ? ` · page ${parsed.page}` : ""}.
      </p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <li key={card.slug}>
            <TeamCard card={card} />
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <TeamsPagination page={parsed.page} hasMore={hasMore} filters={parsed.filters} />
      </div>
    </div>
  );
}
