import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { canAccessOrganiserCreate } from "@/features/account-identity/domain/capabilities";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { listManagedOrganizers } from "@/features/organizers/server/organizer-workspace";
import { createClient } from "@/lib/supabase/server";
import {
  OrganiserWorkspaceShell,
  WorkspacePageHeader,
} from "../../_components/workspace-shell";
import {
  WorkspacePlayerPortalOnly,
  WorkspaceSignInPrompt,
  WorkspaceUnavailable,
} from "../../_components/workspace-states";
import { TournamentDraftForm } from "../_components/tournament-draft-form";

export const metadata: Metadata = {
  title: "New tournament draft",
  description: "Draft a tournament listing for your organizer profile.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function NewTournamentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const raw = await searchParams;
  const value = raw["organizer"];
  const organizerId = Array.isArray(value) ? value[0] : value;
  if (typeof organizerId !== "string" || organizerId.trim() === "" || !UUID_RE.test(organizerId)) {
    return (
      <OrganiserWorkspaceShell>
        <WorkspacePageHeader title="New tournament draft" />
        <div className="mt-6 border border-white/10 bg-arena-900 p-6 text-center">
          <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
            Choose an organiser first
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Tournament drafts belong to exactly one organiser. Choose the organiser profile first.
          </p>
          <Link
            href="/workspace/organizer/tournaments"
            className="mt-4 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Choose organiser
          </Link>
        </div>
      </OrganiserWorkspaceShell>
    );
  }

  const client = await createClient();
  let organizers;
  try {
    organizers = await listManagedOrganizers(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <OrganiserWorkspaceShell>
          <WorkspaceSignInPrompt />
        </OrganiserWorkspaceShell>
      );
    }
    return (
      <OrganiserWorkspaceShell>
        <WorkspaceUnavailable />
      </OrganiserWorkspaceShell>
    );
  }

  if (organizers.length === 0) {
    const capabilities = await resolveAccountCapabilities(client);
    if (capabilities !== null && !canAccessOrganiserCreate(capabilities)) {
      return (
        <OrganiserWorkspaceShell>
          <WorkspacePlayerPortalOnly />
        </OrganiserWorkspaceShell>
      );
    }
  }

  const active = organizers.find((o) => o.id === organizerId);
  if (!active) {
    return (
      <OrganiserWorkspaceShell>
        <WorkspacePageHeader title="New tournament draft" />
        <p className="mt-4 text-sm text-slate-300" role="alert">
          That organiser workspace is not available under your account.
        </p>
        <Link
          href="/workspace/organizer/tournaments"
          className="mt-4 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
        >
          Choose organiser
        </Link>
      </OrganiserWorkspaceShell>
    );
  }

  if (active.trustState !== "confirmed") {
    return (
      <OrganiserWorkspaceShell>
        <WorkspacePageHeader title="New tournament draft" />
        <div
          role="status"
          className="mt-6 border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
        >
          <p className="font-semibold">Organiser verification required</p>
          <p className="mt-1">
            Confirm your organiser before creating tournament drafts. Verification is separate from
            tournament moderation and does not grant publishing approval.
          </p>
          <Link
            href={`/workspace/organizer?organizer=${organizerId}` as Route}
            className="mt-3 inline-flex min-h-[44px] items-center font-semibold underline underline-offset-2"
          >
            Open verification
          </Link>
        </div>
      </OrganiserWorkspaceShell>
    );
  }

  return (
    <OrganiserWorkspaceShell maxWidth="max-w-4xl">
      <WorkspacePageHeader
        title="New tournament draft"
        description="Create a private draft with an external registration link. Submit for review when ready — public discovery stays published-only."
        backLink={
          <Link
            href={`/workspace/organizer/tournaments?organizer=${organizerId}`}
            className="rounded text-slate-400 underline-offset-2 hover:text-white hover:underline"
          >
            ← Back to managed tournaments
          </Link>
        }
      />
      <TournamentDraftForm organizerId={organizerId} />
    </OrganiserWorkspaceShell>
  );
}
