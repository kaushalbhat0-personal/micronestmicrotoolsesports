import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { DirectoryFilterDisclosure } from "@/components/shared/directory-filter-disclosure";
import { countActiveFilters } from "@/components/shared/count-active-filters";
import { OrganizerFiltersForm } from "./_components/organizer-filters";
import { OrganizerResults } from "./_components/organizer-results";
import { OrganizersResultsSkeleton } from "./_components/results-skeleton";
import {
  buildOrganizersCanonicalUrl,
  buildOrganizersMetadata,
  parseOrganizersQuery,
} from "./_lib/query";

const directoryCopy = buildOrganizersMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  robots: { index: false, follow: true },
  ...(buildOrganizersCanonicalUrl("/organizers") === undefined
    ? {}
    : { alternates: { canonical: buildOrganizersCanonicalUrl("/organizers") } }),
};

// Public organizer directory (P9). Thin orchestration only: parse the
// shareable URL query state, render the shell, stream the results block.
// All organizer data flows through OrganizerReader (PROPOSED masked RPC-only,
// local migration): no base-table reads, no elevated client, no new RPCs.
export default async function OrganizersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseOrganizersQuery(await searchParams);
  const activeCount = countActiveFilters(parsed.filters);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Organisers"
        title="Tournament organisers"
        lede="Discover who hosts FRAGIX-listed tournaments. Organiser identities are self-declared — FRAGIX does not claim official event endorsement."
      />

      <div className="mt-6">
        <DirectoryFilterDisclosure activeCount={activeCount}>
          <OrganizerFiltersForm filters={parsed.filters} />
        </DirectoryFilterDisclosure>
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<OrganizersResultsSkeleton />}>
        <OrganizerResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
