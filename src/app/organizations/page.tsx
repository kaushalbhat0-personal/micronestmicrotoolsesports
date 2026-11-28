import type { Metadata } from "next";
import { LaunchDeferredPage } from "@/components/shared/launch-deferred";
import { PUBLIC_ORG_BRAND_DISCOVERY_ENABLED } from "@/config/launch";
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
  robots: { index: false, follow: false },
  ...(buildOrganizationsCanonicalUrl("/organizations") === undefined
    ? {}
    : { alternates: { canonical: buildOrganizationsCanonicalUrl("/organizations") } }),
};

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  if (!PUBLIC_ORG_BRAND_DISCOVERY_ENABLED) {
    return (
      <LaunchDeferredPage
        title="Organization directory"
        lede="Public organisation discovery opens in a later release. FRAGIX is launching first for players and tournament organisers."
      />
    );
  }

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
