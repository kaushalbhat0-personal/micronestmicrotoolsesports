import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { DirectoryFilterDisclosure } from "@/components/shared/directory-filter-disclosure";
import { countActiveFilters } from "@/components/shared/count-active-filters";
import { NewsFilters } from "./_components/news-filters";
import { NewsResults } from "./_components/news-results";
import { NewsResultsSkeleton } from "./_components/results-skeleton";
import {
  buildNewsCanonicalUrl,
  buildNewsMetadata,
  parseNewsQuery,
} from "./_lib/query";

const directoryCopy = buildNewsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  // News discovery defaults to noindex (same posture as the player, team
  // and tournament directories): query-filtered URLs are never indexed.
  robots: { index: false, follow: true },
  ...(buildNewsCanonicalUrl("/news") === undefined
    ? {}
    : { alternates: { canonical: buildNewsCanonicalUrl("/news") } }),
};

// Public news directory (P4). Thin orchestration only: parse the shareable
// URL query state, render the shell, stream the results block. All news data
// flows through ArticleReader (PROPOSED masked RPC pair, no migration
// exists): no base-table reads, no elevated database client, no new RPCs, no
// invented rows.
export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseNewsQuery(await searchParams);
  const activeCount = countActiveFilters(parsed.filters);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="News"
        title="Stories"
        lede="Industry news, tournament coverage, team updates and guides — original reporting and sourced announcements, clearly labelled."
      />

      <div className="mt-6">
        <DirectoryFilterDisclosure activeCount={activeCount}>
          <NewsFilters filters={parsed.filters} />
        </DirectoryFilterDisclosure>
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<NewsResultsSkeleton />}>
        <NewsResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
