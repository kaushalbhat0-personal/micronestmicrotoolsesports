import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamDirectoryValidationError } from "@/features/teams/domain/team-directory";
import { getTeamBySlug } from "@/features/teams/server/team-directory-reader";
import { createClient } from "@/lib/supabase/server";
import { TeamProfileSections } from "../_components/team-profile-sections";
import { TeamShareCard } from "../_components/team-share-card";
import {
  buildTeamDetailMetadata,
  buildTeamNotFoundMetadata,
  buildTeamsCanonicalUrl,
} from "../_lib/query";

type SlugParams = { slug: string };

export const dynamic = "force-dynamic";

// Public team profile. Resolves through getTeamBySlug only. Missing and
// private slugs return identical generic not-found (404-equivalence).
export async function generateMetadata({
  params,
}: {
  params: Promise<SlugParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const client = await createClient();
  try {
    const card = await getTeamBySlug(client, slug);
    if (card === null) {
      const notFoundCopy = buildTeamNotFoundMetadata();
      return {
        title: notFoundCopy.title,
        description: notFoundCopy.description,
        robots: { index: false, follow: true },
      };
    }
    const copy = buildTeamDetailMetadata(card);
    return {
      title: copy.title,
      description: copy.description,
      robots: { index: false, follow: true },
      ...(buildTeamsCanonicalUrl(`/teams/${card.slug}`) === undefined
        ? {}
        : { alternates: { canonical: buildTeamsCanonicalUrl(`/teams/${card.slug}`) } }),
    };
  } catch {
    const notFoundCopy = buildTeamNotFoundMetadata();
    return {
      title: notFoundCopy.title,
      description: notFoundCopy.description,
      robots: { index: false, follow: true },
    };
  }
}

export default async function TeamProfilePage({ params }: { params: Promise<SlugParams> }) {
  const { slug } = await params;
  const client = await createClient();
  let card: Awaited<ReturnType<typeof getTeamBySlug>>;
  try {
    card = await getTeamBySlug(client, slug);
  } catch (error) {
    if (error instanceof TeamDirectoryValidationError) {
      notFound();
    }
    throw error;
  }
  if (card === null) {
    notFound();
  }
  const teamUrl = buildTeamsCanonicalUrl(`/teams/${card.slug}`) ?? `/teams/${card.slug}`;
  return (
    <div className="min-w-0 overflow-x-clip bg-arena-950 text-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <p className="mb-6 text-sm">
          <Link
            href="/teams"
            className="inline-flex min-h-[44px] items-center text-slate-light underline-offset-4 hover:text-paper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            ← Back to team directory
          </Link>
        </p>
        <TeamProfileSections card={card} />
        <div className="mt-8">
          <TeamShareCard card={card} teamUrl={teamUrl} />
        </div>
      </div>
    </div>
  );
}
