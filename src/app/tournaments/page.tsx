import type { Metadata } from "next";
import { Suspense } from "react";
import {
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
  robots: { index: false, follow: true },
  ...(buildTournamentsCanonicalUrl("/tournaments") === undefined
    ? {}
    : { alternates: { canonical: buildTournamentsCanonicalUrl("/tournaments") } }),
};

// Public tournament directory. Thin orchestration only.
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
      <div className="overflow-hidden bg-arena-950 text-white">
        <div className="border-b-2 border-accent-600 px-4 py-8 sm:px-6">
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-300 uppercase">
            <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
            Compete
          </p>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
            Tournament discovery
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Find published competitions, compare entry terms and prize pools, and open registration
            on the organiser&apos;s site when you are ready.
          </p>
        </div>
      </div>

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
