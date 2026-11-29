import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import { ORGANIZER_VERIFICATION_ENABLED } from "@/features/organizers/domain/verification";
import {
  listConfirmedOrganizerVerifications,
  listOrganizerVerificationDecisions,
  listPendingOrganizerVerifications,
} from "@/features/organizers/server/organizer-verification";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";
import { ModerationSignInPrompt } from "../_components/moderation-states";
import { VerificationReviewCard } from "./_components/verification-review-card";

export const metadata: Metadata = {
  title: "Organiser verification · Control Center",
  description: "Super Admin review queue for FRAGIX organiser verification requests.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrganizerVerificationReviewPage() {
  const client = await createClient();

  try {
    await requireSuperAdmin(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <div className="min-h-[70vh] bg-arena-950 text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              Organiser verification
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
              Organiser verification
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

  if (!ORGANIZER_VERIFICATION_ENABLED) {
    return (
      <div className="min-h-[70vh] bg-arena-950 text-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
            Organiser verification
          </h1>
          <p className="mt-3 text-sm text-slate-400" role="status">
            Organiser verification is disabled in this environment.
          </p>
        </div>
      </div>
    );
  }

  const [queue, confirmed] = await Promise.all([
    listPendingOrganizerVerifications(client, 50),
    listConfirmedOrganizerVerifications(client, 50),
  ]);
  const decisionsByCase = new Map<
    string,
    Awaited<ReturnType<typeof listOrganizerVerificationDecisions>>
  >();
  for (const item of [...queue, ...confirmed]) {
    decisionsByCase.set(
      item.caseId,
      await listOrganizerVerificationDecisions(client, item.caseId, 20),
    );
  }

  return (
    <div className="min-h-[70vh] bg-arena-950 text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-accent-300 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
          Control Center
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          Organiser verification
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Manual Discord-evidence review. Approvals do not grant tournament publishing. Reject and
          revoke require a reason. Self-review is blocked.
        </p>
        <div className="mt-6">
          <AdminNav />
        </div>

        <h2 className="mt-8 text-sm font-bold tracking-[0.16em] text-slate-300 uppercase">
          Pending review
        </h2>
        {queue.length === 0 ? (
          <div
            className="mt-4 rounded-none border border-dashed border-white/15 bg-arena-900/60 p-6"
            role="status"
          >
            <p className="font-semibold text-white">No pending verification requests</p>
            <p className="mt-2 text-sm text-slate-400">
              When organisers request verification, cases appear here with their FRAGIX reference.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4">
            {queue.map((item) => (
              <li key={item.caseId}>
                <VerificationReviewCard
                  item={item}
                  decisions={decisionsByCase.get(item.caseId) ?? []}
                />
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-10 text-sm font-bold tracking-[0.16em] text-slate-300 uppercase">
          Verified (revocation)
        </h2>
        {confirmed.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500" role="status">
            No currently verified organisers.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {confirmed.map((item) => (
              <li key={item.caseId}>
                <VerificationReviewCard
                  item={item}
                  decisions={decisionsByCase.get(item.caseId) ?? []}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
