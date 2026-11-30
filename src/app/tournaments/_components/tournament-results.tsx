import { TournamentDirectoryValidationError } from "@/features/tournaments/domain/public-card";
import { searchTournaments } from "@/features/tournaments/server/tournament-reader";
import { createClient } from "@/lib/supabase/server";
import { TournamentCard } from "./tournament-card";
import {
  TournamentsEmptyState,
  TournamentsNoMatchState,
  TournamentsUnavailableState,
} from "./tournament-empty-states";
import { TournamentsPagination } from "./tournaments-pagination";
import {
  TOURNAMENTS_PAGE_SIZE,
  toTournamentSearchInput,
  type ParsedTournamentsQuery,
} from "../_lib/query";

// Async results block for /tournaments (streams inside a Suspense boundary).
// Reads exclusively through TournamentReader — published listings only.
export async function TournamentResults({ parsed }: { parsed: ParsedTournamentsQuery }) {
  const client = await createClient();
  let cards: Awaited<ReturnType<typeof searchTournaments>> = [];
  let hasMore = false;
  let readerError: "invalid" | "unavailable" | null = null;
  try {
    const rows = await searchTournaments(client, toTournamentSearchInput(parsed));
    hasMore = rows.length > TOURNAMENTS_PAGE_SIZE;
    cards = rows.slice(0, TOURNAMENTS_PAGE_SIZE);
  } catch (error) {
    readerError = error instanceof TournamentDirectoryValidationError ? "invalid" : "unavailable";
  }

  const hasActiveFilters =
    parsed.filters.game !== undefined ||
    parsed.filters.region !== undefined ||
    parsed.filters.status !== undefined ||
    parsed.filters.query !== undefined;

  if (readerError === "invalid") {
    return <TournamentsNoMatchState />;
  }

  if (readerError === "unavailable") {
    return <TournamentsUnavailableState />;
  }

  if (cards.length === 0) {
    return <TournamentsEmptyState hasActiveFilters={hasActiveFilters} />;
  }

  const grouped = parsed.filters.status === undefined;
  const sections = grouped
    ? (
        [
          { status: "upcoming", title: "Upcoming" },
          { status: "ongoing", title: "Live now" },
          { status: "completed", title: "Completed" },
        ] as const
      )
        .map((section) => ({
          ...section,
          cards: cards.filter((card) => card.status === section.status),
        }))
        .filter((section) => section.cards.length > 0)
    : [];

  return (
    <div className="mt-6">
      <p role="status" className="text-sm text-slate-600">
        Showing {cards.length} {cards.length === 1 ? "tournament" : "tournaments"}
        {parsed.page > 1 ? ` · page ${parsed.page}` : ""}.
      </p>
      {grouped ? (
        <div className="mt-4 space-y-8">
          {sections.map((section) => (
            <section key={section.status} aria-labelledby={`tournaments-${section.status}`}>
              <h2
                id={`tournaments-${section.status}`}
                className="font-display text-lg font-extrabold tracking-tight uppercase"
              >
                {section.title}
              </h2>
              <ul className="mt-3 grid gap-4 md:grid-cols-2">
                {section.cards.map((card) => (
                  <li key={card.slug} className="min-w-0">
                    <TournamentCard card={card} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {cards.map((card) => (
            <li key={card.slug} className="min-w-0">
              <TournamentCard card={card} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6">
        <TournamentsPagination page={parsed.page} hasMore={hasMore} filters={parsed.filters} />
      </div>
    </div>
  );
}
