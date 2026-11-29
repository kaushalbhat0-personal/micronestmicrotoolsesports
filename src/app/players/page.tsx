import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { ActiveFilters } from "./_components/active-filters";
import { DirectoryFilters } from "./_components/directory-filters";
import { DirectoryResults } from "./_components/directory-results";
import { DirectoryFilterDisclosure } from "@/components/shared/directory-filter-disclosure";
import { countActiveFilters } from "@/components/shared/count-active-filters";
import { ResultsSkeleton } from "./_components/results-skeleton";
import {
  buildCanonicalUrl,
  buildDirectoryMetadata,
  parseDirectoryQuery,
} from "./_lib/query";

const directoryCopy = buildDirectoryMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  // No indexing opt-in exists in the frozen projection (04 section 4), so the
  // directory defaults to noindex. Query-filtered URLs are never indexed.
  robots: { index: false, follow: true },
  ...(buildCanonicalUrl("/players") === undefined
    ? {}
    : { alternates: { canonical: buildCanonicalUrl("/players") } }),
};

// Public player directory (G1-6). Thin orchestration only: parse the
// shareable URL query state, render the shell, stream the results block.
// All player data flows through DirectoryReader (APPROVED D-G1-03 RPC-only):
// no base-table reads, no elevated database client, no new RPCs.
export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseDirectoryQuery(await searchParams);
  const activeCount = countActiveFilters(parsed.filters);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Player discovery"
        title="Discover competitive players."
        lede="Browse FRAGIX players across supported titles, starting with BGMI. Search by game, role, region or name — only players who opted in and completed verified player status appear here."
      >
        <p className="text-xs leading-relaxed text-slate-400">
          You can create a profile and share a PNG without verification. Player discovery requires a
          complete profile, discoverability opt-in, and approved BGMI ownership. No contact details
          are shown.{" "}
          <Link
            href="/about"
            className="font-semibold text-slate-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            How player discovery works
          </Link>
        </p>
      </DirectoryHero>

      <div className="mt-6">
        <DirectoryFilterDisclosure activeCount={activeCount}>
          <DirectoryFilters filters={parsed.filters} />
        </DirectoryFilterDisclosure>
      </div>

      <ActiveFilters filters={parsed.filters} />

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<ResultsSkeleton />}>
        <DirectoryResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
