import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { DirectoryFilterDisclosure } from "@/components/shared/directory-filter-disclosure";
import { countActiveFilters } from "@/components/shared/count-active-filters";
import { TeamFilters } from "./_components/team-filters";
import { TeamResults } from "./_components/team-results";
import { TeamsResultsSkeleton } from "./_components/results-skeleton";
import { buildTeamsCanonicalUrl, parseTeamsQuery } from "./_lib/query";

export const metadata: Metadata = {
  title: "Team directory",
  description: "Search public FRAGIX teams by game, region, name or recruiting status.",
  robots: { index: false, follow: true },
  ...(buildTeamsCanonicalUrl("/teams") === undefined
    ? {}
    : { alternates: { canonical: buildTeamsCanonicalUrl("/teams") } }),
};

export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseTeamsQuery(await searchParams);
  const activeCount = countActiveFilters(parsed.filters);
  const recruitingOnly = parsed.filters.recruitingOnly === true;
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow={recruitingOnly ? "Recruiting" : "Teams"}
        title={recruitingOnly ? "Teams open to new players." : "Discover competitive teams."}
        lede={
          recruitingOnly
            ? "Public teams that indicated they are recruiting. This is not a guarantee of a vacancy or acceptance — open a team page to learn more."
            : "Browse public FRAGIX teams across supported titles, starting with BGMI. Only teams that chose to be discoverable appear here."
        }
      >
        <p className="text-xs leading-relaxed text-slate-400">
          Build squads from real FRAGIX player accounts.{" "}
          <Link
            href="/teams/new"
            className="font-semibold text-slate-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Create a team
          </Link>
          {" · "}
          <Link
            href="/about"
            className="font-semibold text-slate-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            How FRAGIX works
          </Link>
        </p>
      </DirectoryHero>

      <div className="mt-6">
        <DirectoryFilterDisclosure activeCount={activeCount}>
          <TeamFilters filters={parsed.filters} />
        </DirectoryFilterDisclosure>
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense fallback={<TeamsResultsSkeleton />}>
        <TeamResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
