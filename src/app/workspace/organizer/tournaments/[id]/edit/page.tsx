import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { OrganizerDirectoryValidationError } from "@/features/organizers/domain/organizer";
import { getManagedTournament } from "@/features/organizers/server/organizer-workspace";
import { latestReturnToDraftReason } from "@/features/tournaments/domain/moderation";
import {
  DEFAULT_DISPLAY_TIMEZONE,
  gameKeyLabel,
  isoInstantToWallParts,
  minorToRupeeInput,
  tournamentStatusLabel,
} from "@/features/tournaments/domain/presentation";
import { listTournamentModerationDecisions } from "@/features/tournaments/server/tournament-moderation";
import { createClient } from "@/lib/supabase/server";
import {
  OrganiserWorkspaceShell,
  WorkspacePageHeader,
} from "../../../_components/workspace-shell";
import { WorkspaceSignInPrompt, WorkspaceUnavailable } from "../../../_components/workspace-states";
import { TournamentEditForm } from "../../_components/tournament-edit-form";

export const metadata: Metadata = {
  title: "Edit tournament draft",
  description: "Edit a tournament draft for your organizer profile.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EditTournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await createClient();
  let tournament: Awaited<ReturnType<typeof getManagedTournament>>;
  try {
    tournament = await getManagedTournament(client, id);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <OrganiserWorkspaceShell>
          <WorkspaceSignInPrompt />
        </OrganiserWorkspaceShell>
      );
    }
    if (error instanceof OrganizerDirectoryValidationError) {
      notFound();
    }
    return (
      <OrganiserWorkspaceShell>
        <WorkspaceUnavailable />
      </OrganiserWorkspaceShell>
    );
  }
  if (tournament === null) {
    notFound();
  }

  let rejectionReason: string | null = null;
  try {
    const decisions = await listTournamentModerationDecisions(client, tournament.id, 20);
    rejectionReason = latestReturnToDraftReason(decisions);
  } catch {
    rejectionReason = null;
  }

  const canWithdrawRole = tournament.role === "owner" || tournament.role === "admin";
  const zone =
    tournament.timezone && tournament.timezone.length > 0
      ? tournament.timezone
      : DEFAULT_DISPLAY_TIMEZONE;
  const startParts = isoInstantToWallParts(tournament.startsAt, zone);
  const endParts = isoInstantToWallParts(tournament.endsAt, zone);
  const closesParts = tournament.registrationClosesAt
    ? isoInstantToWallParts(tournament.registrationClosesAt, zone)
    : null;

  return (
    <OrganiserWorkspaceShell maxWidth="max-w-4xl">
      <WorkspacePageHeader
        title="Manage tournament"
        description={
          <>
            <span className="font-semibold text-white">{tournament.title}</span>
            <span className="text-slate-400"> · </span>
            <span>{tournamentStatusLabel(tournament.lifecycle)}</span>
            <span className="text-slate-400"> · </span>
            <span className="font-mono text-slate-400">/{tournament.slug}</span>
            <span className="mt-2 block text-slate-400">
              Tournament URL and game stay locked. Organiser verification does not grant publishing
              approval.
            </span>
          </>
        }
        backLink={
          <Link
            href={`/workspace/organizer/tournaments?organizer=${tournament.organizerId}`}
            className="rounded text-slate-400 underline-offset-2 hover:text-white hover:underline"
          >
            ← Back to managed tournaments
          </Link>
        }
      />
      <TournamentEditForm
        tournamentId={tournament.id}
        lifecycle={tournament.lifecycle}
        canWithdrawRole={canWithdrawRole}
        rejectionReason={
          tournament.lifecycle === "draft" || tournament.lifecycle === "unpublished"
            ? rejectionReason
            : null
        }
        initial={{
          title: tournament.title,
          regionCode: tournament.regionCode,
          format: tournament.format,
          timezone: zone,
          startsDate: startParts?.date ?? "",
          startsTime: startParts?.time ?? "",
          endsDate: endParts?.date ?? "",
          endsTime: endParts?.time ?? "",
          registrationUrl: tournament.registrationUrl ?? "",
          description: tournament.description ?? "",
          contactInstructions: tournament.contactInstructions ?? "",
          entryFeeRupees: minorToRupeeInput(tournament.entryFeeMinor),
          prizePoolRupees: minorToRupeeInput(tournament.prizePoolMinor),
          registrationClosesDate: closesParts?.date ?? "",
          registrationClosesTime: closesParts?.time ?? "",
          slug: tournament.slug,
          gameLabel: gameKeyLabel(tournament.gameKey),
        }}
      />
    </OrganiserWorkspaceShell>
  );
}
