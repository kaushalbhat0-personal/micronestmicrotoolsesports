import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { listManagedOrganizers } from "@/features/organizers/server/organizer-workspace";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceSignInPrompt, WorkspaceUnavailable } from "../../_components/workspace-states";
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
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New tournament draft</h1>
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-lg font-semibold">Choose an organizer first</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tournament drafts belong to exactly one organizer. Choose the organizer profile first.
          </p>
          <Link
            href="/workspace/organizer/tournaments"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Choose organizer
          </Link>
        </div>
      </div>
    );
  }

  const client = await createClient();
  let organizers;
  try {
    organizers = await listManagedOrganizers(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <WorkspaceSignInPrompt />
        </div>
      );
    }
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <WorkspaceUnavailable />
      </div>
    );
  }

  const active = organizers.find((o) => o.id === organizerId);
  if (!active) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New tournament draft</h1>
        <p className="mt-4 text-sm text-slate-600" role="alert">
          That organiser workspace is not available under your account.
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

  if (active.trustState !== "confirmed") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New tournament draft</h1>
        <div
          role="status"
          className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <p className="font-semibold">Organiser verification required</p>
          <p className="mt-1">
            Confirm your organiser before creating tournament drafts. Verification is separate from
            tournament moderation.
          </p>
          <Link
            href={`/workspace/organizer?organizer=${organizerId}` as Route}
            className="mt-3 inline-flex min-h-[44px] items-center font-semibold underline underline-offset-2"
          >
            Open verification
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="mb-4 text-sm">
        <Link
          href={`/workspace/organizer/tournaments?organizer=${organizerId}`}
          className="rounded text-slate-600 underline-offset-2 hover:underline"
        >
          ← Back to managed tournaments
        </Link>
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New tournament draft</h1>
      <p className="mt-3 text-sm text-slate-600">
        Create a private draft with an external registration URL. Submit for review when ready —
        public discovery stays published-only.
      </p>
      <TournamentDraftForm organizerId={organizerId} />
    </div>
  );
}
