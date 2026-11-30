import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  TournamentDirectoryOperationError,
  TournamentDirectoryValidationError,
} from "@/features/tournaments/domain/public-card";
import { getTournamentBySlug } from "@/features/tournaments/server/tournament-reader";
import { createClient } from "@/lib/supabase/server";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { TournamentDetail } from "../_components/tournament-detail";
import {
  buildTournamentDetailMetadata,
  buildTournamentNotFoundMetadata,
  buildTournamentUnavailableMetadata,
  buildTournamentsCanonicalUrl,
} from "../_lib/query";

type SlugParams = { slug: string };

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<SlugParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const client = await createClient();
  try {
    const card = await getTournamentBySlug(client, slug);
    if (card === null) {
      const notFoundCopy = buildTournamentNotFoundMetadata();
      return {
        title: notFoundCopy.title,
        description: notFoundCopy.description,
        robots: { index: false, follow: true },
      };
    }
    const copy = buildTournamentDetailMetadata(card);
    return {
      title: copy.title,
      description: copy.description,
      robots: { index: false, follow: true },
      ...(buildTournamentsCanonicalUrl(`/tournaments/${card.slug}`) === undefined
        ? {}
        : { alternates: { canonical: buildTournamentsCanonicalUrl(`/tournaments/${card.slug}`) } }),
    };
  } catch (error) {
    if (error instanceof TournamentDirectoryOperationError) {
      const unavailableCopy = buildTournamentUnavailableMetadata();
      return {
        title: unavailableCopy.title,
        description: unavailableCopy.description,
        robots: { index: false, follow: true },
      };
    }
    const notFoundCopy = buildTournamentNotFoundMetadata();
    return {
      title: notFoundCopy.title,
      description: notFoundCopy.description,
      robots: { index: false, follow: true },
    };
  }
}

export default async function TournamentDetailPage({ params }: { params: Promise<SlugParams> }) {
  const { slug } = await params;
  const client = await createClient();
  let card: Awaited<ReturnType<typeof getTournamentBySlug>>;
  try {
    card = await getTournamentBySlug(client, slug);
  } catch (error) {
    if (error instanceof TournamentDirectoryValidationError) {
      notFound();
    }
    if (error instanceof TournamentDirectoryOperationError) {
      return (
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          <p className="mb-6 text-sm">
            <Link
              href="/tournaments"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-slate-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              ← Back to tournaments
            </Link>
          </p>
          <div role="alert" className="border border-slate-200 bg-paper px-5 py-10 text-center">
            <div className="mx-auto mb-4 h-0.5 w-12 bg-accent-600" aria-hidden="true" />
            <h1 className="font-display text-xl font-extrabold tracking-tight uppercase">
              Tournament unavailable
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-slate-600">
              Could not load this tournament listing. Please try again.
            </p>
            <Link
              href="/tournaments"
              className="mt-6 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              Back to tournaments
            </Link>
          </div>
        </div>
      );
    }
    throw error;
  }
  if (card === null) {
    notFound();
  }
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <PageViewTracker eventName="tournament_detail_viewed" />
      <p className="mb-6 text-sm">
        <Link
          href="/tournaments"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-slate-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          ← Back to tournaments
        </Link>
      </p>
      <TournamentDetail card={card} />
    </div>
  );
}
