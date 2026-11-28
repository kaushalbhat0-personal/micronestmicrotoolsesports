import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { OrganizationFiltersForm } from "./_components/organization-filters";
import { OrganizationResults } from "./_components/organization-results";
import { OrganizationsResultsSkeleton } from "./_components/results-skeleton";
import {
  buildOrganizationsCanonicalUrl,
  buildOrganizationsMetadata,
  parseOrganizationsQuery,
} from "./_lib/query";

const directoryCopy = buildOrganizationsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  robots: { index: false, follow: true },
  ...(buildOrganizationsCanonicalUrl("/organizations") === undefined
    ? {}
    : { alternates: { canonical: buildOrganizationsCanonicalUrl("/organizations") } }),
};

// Public organization directory (P8). Thin orchestration only: parse the
// shareable URL query state, render the shell, stream the results block.
// All organization data flows through OrganizationReader (PROPOSED RPC-only,
// no migration exists): no base-table reads, no elevated client, no new RPCs.
export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseOrganizationsQuery(await searchParams);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Organizations"
        title="Organization directory"
        lede="Discover public organizations. Teams stay independently discoverable whether or not they are associated with an organization."
      />

      <div className="mt-6">
        <OrganizationFiltersForm filters={parsed.filters} />
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<OrganizationsResultsSkeleton />}>
        <OrganizationResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
