import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { TeamFilters } from "./_components/team-filters";
import { TeamResults } from "./_components/team-results";
import { TeamsResultsSkeleton } from "./_components/results-skeleton";
import { buildTeamsCanonicalUrl, buildTeamsMetadata, parseTeamsQuery } from "./_lib/query";

const directoryCopy = buildTeamsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  // Team discovery defaults to noindex (same posture as the player
  // directory): query-filtered URLs are never indexed.
  robots: { index: false, follow: true },
  ...(buildTeamsCanonicalUrl("/teams") === undefined
    ? {}
    : { alternates: { canonical: buildTeamsCanonicalUrl("/teams") } }),
};

// Public team directory (P1). Thin orchestration only: parse the shareable
// URL query state, render the shell, stream the results block. All team data
// flows through TeamDirectoryReader (D1 masked RPC pair, UNAPPLIED): no
// base-table reads, no elevated database client, no new RPCs, no invented
// rows. Levels render as self-reported wherever they appear.
export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseTeamsQuery(await searchParams);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Team registry"
        title="Team directory"
        lede="Discover public teams. Only teams that chose to be discoverable appear here."
      />

      <div className="mt-6">
        <TeamFilters filters={parsed.filters} />
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<TeamsResultsSkeleton />}>
        <TeamResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
