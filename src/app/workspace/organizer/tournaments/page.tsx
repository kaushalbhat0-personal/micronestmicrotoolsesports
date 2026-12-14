import type { Metadata } from "next";
import type { Route } from "next";
import { Suspense, type ReactElement } from "react";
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
  isOrganizerTrustState,
  organizerTrustLabel,
} from "@/features/organizers/domain/trust";
import { canEditTournamentLifecycle } from "@/features/tournaments/domain/moderation";
import { tournamentStatusLabel } from "@/features/tournaments/domain/presentation";
import { canAccessOrganiserCreate } from "@/features/account-identity/domain/capabilities";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui";
import { OrganiserWorkspaceNav } from "../_components/workspace-nav";
import {
  OrganiserWorkspaceShell,
  WorkspacePageHeader,
} from "../_components/workspace-shell";
import {
  WorkspacePlayerPortalOnly,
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

function lifecycleTone(
  lifecycle: OrganizerTournamentLifecycle,
): "success" | "info" | "warning" | "neutral" {
  if (lifecycle === "published") return "success";
  if (lifecycle === "submitted") return "info";
  if (lifecycle === "unpublished") return "warning";
  return "neutral";
}

function LifecycleBadge({ lifecycle }: { lifecycle: OrganizerTournamentLifecycle }) {
  return (
    <Badge tone={lifecycleTone(lifecycle)} className="normal-case tracking-normal">
      {tournamentStatusLabel(lifecycle)}
    </Badge>
  );
}

function formatRole(role: string): string {
  if (role === "owner") return "Owner";
  if (role === "admin") return "Admin";
  if (role === "staff") return "Staff";
  return role;
}

async function playerOnlyWorkspace(
  client: Awaited<ReturnType<typeof createClient>>,
): Promise<ReactElement> {
  const capabilities = await resolveAccountCapabilities(client);
  if (capabilities !== null && !canAccessOrganiserCreate(capabilities)) {
    return <WorkspacePlayerPortalOnly />;
  }
  return (
    <p className="mt-2 text-sm text-slate-300">
      No organiser profiles under your management yet.{" "}
      <Link
        href={"/onboarding/organiser" as Route}
        className="font-semibold text-accent-300 underline-offset-2 hover:underline"
      >
        Create an organiser
      </Link>{" "}
      first.
    </p>
  );
}

async function ManagedList({ organizerId }: { organizerId: string | undefined }) {
  const client = await createClient();
  try {
    const organizers = await listManagedOrganizers(client);
    if (organizerId === undefined) {
      return (
        <div className="mt-6">
          <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
            Choose an organiser
          </h2>
          {organizers.length === 0 ? (
            await playerOnlyWorkspace(client)
          ) : (
            <ul className="mt-4 grid gap-3">
              {organizers.map((organizer) => (
                <li key={organizer.id} className="border border-white/10 bg-arena-900 p-4">
                  <Link
                    href={`/workspace/organizer/tournaments?organizer=${organizer.id}`}
                    className="font-medium text-white underline-offset-2 hover:underline"
                  >
                    {organizer.name}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                    <span className="font-mono text-slate-400">@{organizer.slug}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRole(organizer.role)}</span>
                    {isOrganizerTrustState(organizer.trustState) ? (
                      <Badge tone="neutral" className="normal-case tracking-normal">
                        {organizerTrustLabel(organizer.trustState)}
                      </Badge>
                    ) : null}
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
        <OrganiserWorkspaceNav organizerId={organizerId} active="tournaments" />
        {!confirmed ? (
          <div
            role="status"
            className="mt-4 border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
          >
            Tournament drafts require a confirmed organiser. Complete verification from your{" "}
            <Link
              href={`/workspace/organizer?organizer=${organizerId}` as Route}
              className="font-semibold underline underline-offset-2"
            >
              organiser workspace
            </Link>{" "}
            before creating or submitting listings. Verification does not grant publishing approval.
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-slate-300">
            {tournaments.length === 0
              ? "No tournaments under this organiser yet."
              : `${tournaments.length} ${tournaments.length === 1 ? "tournament" : "tournaments"}.`}
          </p>
          {confirmed ? (
            <Link
              href={`/workspace/organizer/tournaments/new?organizer=${organizerId}`}
              className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
            >
              New tournament
            </Link>
          ) : (
            <span
              aria-disabled="true"
              title="Confirm organiser verification first"
              className="inline-flex min-h-[44px] cursor-not-allowed items-center bg-white/10 px-4 text-sm font-bold tracking-wide text-slate-500 uppercase"
            >
              New tournament
            </span>
          )}
        </div>
        {tournaments.length === 0 ? (
          <div className="mt-4 border border-dashed border-white/20 bg-arena-900 p-6 text-center">
            <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
              No tournaments yet
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Create a draft with an external registration link, then submit it for moderator
              review. Public discovery stays published-only.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {tournaments.map((tournament) => {
              const canEdit = canEditTournamentLifecycle(tournament.lifecycle);
              return (
                <li key={tournament.id} className="border border-white/10 bg-arena-900 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-white">{tournament.title}</h2>
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                        <LifecycleBadge lifecycle={tournament.lifecycle} />
                        <span className="font-mono text-slate-500">/{tournament.slug}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRole(tournament.role)}</span>
                      </p>
                    </div>
                    <Link
                      href={`/workspace/organizer/tournaments/${tournament.id}/edit`}
                      className="inline-flex min-h-[44px] items-center border border-white/20 px-4 text-sm font-semibold text-white hover:border-accent-600"
                    >
                      {canEdit ? "Edit draft" : "View / manage"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-sm text-slate-400">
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
        <div className="mt-6 border border-white/10 bg-arena-900 p-6 text-center">
          <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
            Invalid organiser reference
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            This organiser reference is not available. Choose an organiser again.
          </p>
          <Link
            href="/workspace/organizer/tournaments"
            className="mt-4 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Choose organiser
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
    <OrganiserWorkspaceShell>
      <WorkspacePageHeader
        title="Managed tournaments"
        description="Drafts, pending review, published, and withdrawn listings for one organiser. Cross-organiser access is never permitted."
        backLink={
          <Link
            href="/workspace/organizer"
            className="rounded text-slate-400 underline-offset-2 hover:text-white hover:underline"
          >
            ← Back to organiser workspace
          </Link>
        }
      />
      <Suspense fallback={<WorkspaceSkeleton />}>
        <ManagedListLoader searchParams={searchParams} />
      </Suspense>
    </OrganiserWorkspaceShell>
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
