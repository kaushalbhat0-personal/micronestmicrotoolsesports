import { Suspense } from "react";
import type { Metadata } from "next";
import {
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "@/components/shared/directory-shell";
import { ToolsFilters } from "./_components/tools-filters";
import { ToolsResults } from "./_components/tools-results";
import { buildToolsCanonicalUrl, buildToolsMetadata, parseToolsQuery } from "./_lib/query";

const directoryCopy = buildToolsMetadata();

export const metadata: Metadata = {
  title: directoryCopy.title,
  description: directoryCopy.description,
  robots: { index: false, follow: true },
  ...(buildToolsCanonicalUrl("/tools") === undefined
    ? {}
    : { alternates: { canonical: buildToolsCanonicalUrl("/tools") } }),
};

// Public tools directory (P5). Thin orchestration: parse the shareable URL
// query state, render the shell, filter the static registry. No database,
// no outage state, no invented rows.
export default async function ToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseToolsQuery(await searchParams);
  return (
    <DirectoryPageShell>
      <DirectoryHero
        eyebrow="Tools"
        title="Plan like a pro"
        lede="Free planning calculators for organizers and teams. Everything runs in your browser — no account, no uploads, no payments."
      />

      <div className="mt-6">
        <ToolsFilters filters={parsed.filters} />
      </div>

      <InvalidFiltersBanner invalid={parsed.invalid} />

      <Suspense
        fallback={
          <p role="status" className="mt-6 text-sm text-slate-500">
            Loading tools…
          </p>
        }
      >
        <ToolsResults parsed={parsed} />
      </Suspense>
    </DirectoryPageShell>
  );
}
