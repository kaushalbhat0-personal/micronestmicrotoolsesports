import type { Metadata } from "next";
import type { Route } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import {
  OrganizerDirectoryValidationError,
  OrganizerDirectoryOperationError,
} from "@/features/organizers/domain/organizer";
import {
  listManagedOrganizers,
  listManagedTournaments,
} from "@/features/organizers/server/organizer-workspace";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import {
  canEditTournamentLifecycle,
  tournamentLifecycleLabel,
} from "@/features/tournaments/domain/moderation";
import { createClient } from "@/lib/supabase/server";
import {
  WorkspaceSignInPrompt,
  WorkspaceSkeleton,
  WorkspaceUnavailable,
} from "../_components/workspace-states";

export const metadata: Metadata = {
  title: "Managed tournaments",
  description: "Review your organizer tournament drafts and published listings.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function LifecycleBadge({ lifecycle }: { lifecycle: OrganizerTournamentLifecycle }) {
  const tone =
    lifecycle === "published"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : lifecycle === "submitted"
        ? "border-sky-200 bg-sky-50 text-sky-950"
        : lifecycle === "unpublished"
          ? "border-amber-200 bg-amber-50 text-amber-950"
          : "border-slate-200 bg-slate-50 text-slate-800";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${tone}`}
    >
      {tournamentLifecycleLabel(lifecycle)}
    </span>
  );
}

async function ManagedList({ organizerId }: { organizerId: string | undefined }) {
  const client = await createClient();
  try {
    const organizers = await listManagedOrganizers(client);
    if (organizerId === undefined) {
      return (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Choose an organizer</h2>
          {organizers.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              No organizer profiles under your management yet.{" "}
              <Link
                href={"/onboarding/organiser" as Route}
                className="font-semibold text-accent-600 underline-offset-2 hover:underline"
              >
                Create an organiser
              </Link>{" "}
              first.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {organizers.map((organizer) => (
                <li key={organizer.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <Link
                    href={`/workspace/organizer/tournaments?organizer=${organizer.id}`}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {organizer.name} (@{organizer.slug})
                  </Link>
                  <p className="mt-1 text-sm text-slate-600">
                    {organizer.role} · Trust: {organizer.trustState}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    if (!UUID_RE.test(organizerId)) {
      throw new OrganizerDirectoryValidationError();
    }
    const active = organizers.find((o) => o.id === organizerId);
    const confirmed = active?.trustState === "confirmed";
    const tournaments = await listManagedTournaments(client, organizerId);
    return (
      <div className="mt-6">
        {!confirmed ? (
          <div
            role="status"
            className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            Tournament drafts require a confirmed organiser. Complete verification from your{" "}
            <Link
              href={`/workspace/organizer?organizer=${organizerId}` as Route}
              className="font-semibold underline underline-offset-2"
            >
              organiser workspace
            </Link>{" "}
            before creating or submitting listings.
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-slate-600">
            {tournaments.length === 0
              ? "No tournaments under this organizer yet."
              : `${tournaments.length} ${tournaments.length === 1 ? "tournament" : "tournaments"}.`}
          </p>
          {confirmed ? (
            <Link
              href={`/workspace/organizer/tournaments/new?organizer=${organizerId}`}
              className="inline-flex min-h-[44px] items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              New tournament draft
            </Link>
          ) : (
            <span
              aria-disabled="true"
              title="Confirm organiser verification first"
              className="inline-flex min-h-[44px] cursor-not-allowed items-center rounded-md bg-slate-300 px-4 py-2 text-sm font-medium text-slate-600"
            >
              New tournament draft
            </span>
          )}
        </div>
        {tournaments.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center">
            <h2 className="text-lg font-semibold">No tournaments yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              Create a draft with an external registration link, then submit it for moderator
              review. Public discovery stays published-only.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {tournaments.map((tournament) => {
              const canEdit = canEditTournamentLifecycle(tournament.lifecycle);
              return (
                <li key={tournament.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold">{tournament.title}</h2>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        <span>@{tournament.slug}</span>
                        <LifecycleBadge lifecycle={tournament.lifecycle} />
                        <span>· {tournament.role}</span>
                      </p>
                    </div>
                    <Link
                      href={`/workspace/organizer/tournaments/${tournament.id}/edit`}
                      className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                    >
                      {canEdit ? "Edit draft" : "View / manage"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-sm text-slate-600">
          Organiser verification and tournament approval are separate. Only published listings
          appear in public search.
        </p>
      </div>
    );
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return <WorkspaceSignInPrompt />;
    }
    if (error instanceof OrganizerDirectoryValidationError) {
      return (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-lg font-semibold">Invalid organizer reference</h2>
          <p className="mt-2 text-sm text-slate-600">
            This organizer reference is not available. Choose an organizer again.
          </p>
          <Link
            href="/workspace/organizer/tournaments"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Choose organizer
          </Link>
        </div>
      );
    }
    if (error instanceof OrganizerDirectoryOperationError) {
      return <WorkspaceUnavailable />;
    }
    return <WorkspaceUnavailable />;
  }
}

export default function ManagedTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="mb-4 text-sm">
        <Link
          href="/workspace/organizer"
          className="rounded text-slate-600 underline-offset-2 hover:underline"
        >
          ← Back to organizer workspace
        </Link>
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Managed tournaments</h1>
      <p className="mt-3 text-sm text-slate-600">
        Drafts, pending review, published, and withdrawn listings for one organizer. Cross-organizer
        access is never permitted.
      </p>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <ManagedListLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ManagedListLoader({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const raw = await searchParams;
  const value = raw["organizer"];
  const organizerId = Array.isArray(value) ? value[0] : value;
  return <ManagedList organizerId={organizerId} />;
}
