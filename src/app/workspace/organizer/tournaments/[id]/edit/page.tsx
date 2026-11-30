import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { OrganizerDirectoryValidationError } from "@/features/organizers/domain/organizer";
import { getManagedTournament } from "@/features/organizers/server/organizer-workspace";
import {
  latestReturnToDraftReason,
  tournamentLifecycleLabel,
} from "@/features/tournaments/domain/moderation";
import { listTournamentModerationDecisions } from "@/features/tournaments/server/tournament-moderation";
import { createClient } from "@/lib/supabase/server";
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
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <WorkspaceSignInPrompt />
        </div>
      );
    }
    if (error instanceof OrganizerDirectoryValidationError) {
      notFound();
    }
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <WorkspaceUnavailable />
      </div>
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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="mb-4 text-sm">
        <Link
          href={`/workspace/organizer/tournaments?organizer=${tournament.organizerId}`}
          className="rounded text-slate-600 underline-offset-2 hover:underline"
        >
          ← Back to managed tournaments
        </Link>
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Manage tournament</h1>
      <p className="mt-3 text-sm text-slate-600">
        {tournament.title} (@{tournament.slug}) · {tournamentLifecycleLabel(tournament.lifecycle)} ·
        your basis: {tournament.role}. Slug and game stay locked.
      </p>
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
          startsAt: tournament.startsAt,
          endsAt: tournament.endsAt,
          timezone: tournament.timezone,
          registrationUrl: tournament.registrationUrl ?? "",
          description: tournament.description ?? "",
          contactInstructions: tournament.contactInstructions ?? "",
          entryFeeMinor:
            tournament.entryFeeMinor !== null ? String(tournament.entryFeeMinor) : "",
          entryFeeCurrency: tournament.currency ?? "",
          prizePoolMinor:
            tournament.prizePoolMinor !== null ? String(tournament.prizePoolMinor) : "",
          prizePoolCurrency: tournament.currency ?? "",
        }}
      />
    </div>
  );
}
