import type { Metadata } from "next";
import { Suspense } from "react";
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
  robots: { index: false, follow: true },
  ...(buildBrandsCanonicalUrl("/brands") === undefined
    ? {}
    : { alternates: { canonical: buildBrandsCanonicalUrl("/brands") } }),
};

// Public brand directory (P8). Thin orchestration only: parse the shareable
// URL query state, render the shell, stream the results block. All brand data
// flows through BrandReader (PROPOSED RPC-only, no migration exists): no
// base-table reads, no elevated client, no new RPCs. Interest filters select
// declared intent only — never availability.
export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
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
