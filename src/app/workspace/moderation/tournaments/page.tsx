import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import { TOURNAMENT_MODERATED_PUBLISHING_ENABLED } from "@/features/tournaments/domain/moderation";
import {
  listSubmittedTournamentsForModeration,
  listTournamentModerationDecisions,
} from "@/features/tournaments/server/tournament-moderation";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";
import { ModerationSignInPrompt } from "../_components/moderation-states";
import { TournamentReviewCard } from "./_components/tournament-review-card";

export const metadata: Metadata = {
  title: "Tournament reviews · Control Center",
  description: "Super Admin review queue for submitted FRAGIX tournament listings.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ModerationTournamentsPage() {
  const client = await createClient();

  try {
    await requireSuperAdmin(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <div className="min-h-[70vh] bg-arena-950 text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              Tournament reviews
            </h1>
            <div className="mt-6 text-slate-300">
              <ModerationSignInPrompt />
            </div>
          </div>
        </div>
      );
    }
    if (error instanceof ForbiddenSuperAdminError) {
      return (
        <div className="min-h-[70vh] bg-arena-950 text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              Tournament reviews
            </h1>
            <p className="mt-3 text-sm text-slate-400" role="alert">
              Not allowed. This queue is limited to platform super-admins.
            </p>
            <p className="mt-4">
              <Link
                href={"/workspace/admin" as Route}
                className="text-sm font-semibold text-accent-300 underline underline-offset-2"
              >
                Back to Control Center
              </Link>
            </p>
          </div>
        </div>
      );
    }
    throw error;
  }

  if (!TOURNAMENT_MODERATED_PUBLISHING_ENABLED) {
    return (
      <div className="min-h-[70vh] bg-arena-950 text-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
            Tournament reviews
          </h1>
          <p className="mt-3 text-sm text-slate-400" role="status">
            Moderated tournament publishing is disabled in this environment.
          </p>
        </div>
      </div>
    );
  }

  let queue: Awaited<ReturnType<typeof listSubmittedTournamentsForModeration>> = [];
  let loadError: string | null = null;
  try {
    queue = await listSubmittedTournamentsForModeration(client, 50);
  } catch {
    loadError = "Could not load the moderation queue. Refresh to retry.";
  }

  const decisionsByTournament = new Map<
    string,
    Awaited<ReturnType<typeof listTournamentModerationDecisions>>
  >();
  for (const item of queue) {
    try {
      decisionsByTournament.set(
        item.id,
        await listTournamentModerationDecisions(client, item.id, 20),
      );
    } catch {
      decisionsByTournament.set(item.id, []);
    }
  }

  return (
    <div className="min-h-[70vh] bg-arena-950 text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <header className="border-b-2 border-accent-600 pb-6">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-accent-300 uppercase">
            <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
            Control Center
          </p>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
            Tournament reviews
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Review submitted listings. Approve publishes to discovery; return for changes with a
            reason. Organiser verification is a separate queue. Self-approval is blocked in the
            database.
          </p>
          {loadError === null ? (
            <p className="mt-4 text-sm text-slate-300" role="status">
              {queue.length === 0
                ? "No tournaments pending review."
                : `${queue.length} ${queue.length === 1 ? "tournament" : "tournaments"} pending review.`}
            </p>
          ) : null}
        </header>
        <div className="mt-6">
          <AdminNav />
        </div>

        {loadError !== null ? (
          <div
            role="alert"
            className="mt-8 border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-100"
          >
            <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
              Queue unavailable
            </h2>
            <p className="mt-2">{loadError}</p>
          </div>
        ) : queue.length === 0 ? (
          <div className="mt-8 rounded-none border border-dashed border-white/20 bg-arena-900 p-6" role="status">
            <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
              No submissions waiting
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              When confirmed organisers submit drafts, they appear here for approve or return-for-changes
              decisions.
            </p>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4">
            {queue.map((item) => (
              <li key={item.id}>
                <TournamentReviewCard
                  item={item}
                  decisions={decisionsByTournament.get(item.id) ?? []}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
