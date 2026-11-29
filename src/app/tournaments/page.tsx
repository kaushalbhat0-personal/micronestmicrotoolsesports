import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { DirectoryFilterDisclosure } from "@/components/shared/directory-filter-disclosure";
import { countActiveFilters } from "@/components/shared/count-active-filters";
import { TournamentFilters } from "./_components/tournament-filters";
import { TournamentResults } from "./_components/tournament-results";
import { TournamentsResultsSkeleton } from "./_components/results-skeleton";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import {
  buildTournamentsCanonicalUrl,
  buildTournamentsMetadata,
  parseTournamentsQuery,
} from "./_lib/query";

const directoryCopy = buildTournamentsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  // Tournament discovery defaults to noindex (same posture as the player
  // and team directories): query-filtered URLs are never indexed.
  robots: { index: false, follow: true },
  ...(buildTournamentsCanonicalUrl("/tournaments") === undefined
    ? {}
    : { alternates: { canonical: buildTournamentsCanonicalUrl("/tournaments") } }),
};

// Public tournament directory (P3). Thin orchestration only: parse the
// shareable URL query state, render the shell, stream the results block.
// All tournament data flows through TournamentReader (PROPOSED masked RPC
// pair, no migration exists): no base-table reads, no elevated database
// client, no new RPCs, no invented rows.
export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseTournamentsQuery(await searchParams);
  const activeCount = countActiveFilters(parsed.filters);
  return (
    <DirectoryPageShell>
      <PageViewTracker eventName="tournament_directory_viewed" />
      <DirectoryHero
        eyebrow="Tournaments"
        title="Compete"
        lede="Discover tournaments and understand whether you can participate — entry terms, eligibility, and registration handoff up front."
      />

      <div className="mt-6">
        <DirectoryFilterDisclosure activeCount={activeCount}>
          <TournamentFilters filters={parsed.filters} />
        </DirectoryFilterDisclosure>
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<TournamentsResultsSkeleton />}>
        <TournamentResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
