import type { Metadata } from "next";
import { Suspense } from "react";
import { LaunchDeferredPage } from "@/components/shared/launch-deferred";
import { PUBLIC_ORG_BRAND_DISCOVERY_ENABLED } from "@/config/launch";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { BrandFiltersForm } from "./_components/brand-filters";
import { BrandResults } from "./_components/brand-results";
import { BrandsResultsSkeleton } from "./_components/results-skeleton";
import { buildBrandsCanonicalUrl, buildBrandsMetadata, parseBrandsQuery } from "./_lib/query";

const directoryCopy = buildBrandsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  robots: { index: false, follow: false },
  ...(buildBrandsCanonicalUrl("/brands") === undefined
    ? {}
    : { alternates: { canonical: buildBrandsCanonicalUrl("/brands") } }),
};

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  if (!PUBLIC_ORG_BRAND_DISCOVERY_ENABLED) {
    return (
      <LaunchDeferredPage
        title="Brand directory"
        lede="Public brand discovery opens in a later release. FRAGIX is launching first for players and tournament organisers."
      />
    );
  }

  const parsed = parseBrandsQuery(await searchParams);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Brands"
        title="Brand directory"
        lede="Discover public brand profiles. Interests are declared intent — they do not claim a brand is looking for partners."
      />
      <div className="mt-6">
        <BrandFiltersForm filters={parsed.filters} />
      </div>
      <InvalidFiltersBanner invalid={parsed.invalid} />
      <Suspense fallback={<BrandsResultsSkeleton />}>
        <BrandResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
