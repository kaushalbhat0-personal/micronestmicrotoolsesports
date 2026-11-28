import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import {
  listCaseEvidenceForReview,
  listPendingBgmiOwnershipCases,
} from "@/features/player-profile/server/bgmi-ownership";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";
import { ModerationSignInPrompt } from "../_components/moderation-states";
import { ReviewCaseCard } from "./_components/review-case-card";

export const metadata: Metadata = {
  title: "BGMI ownership review · Control Center",
  description: "Super-admin review queue for private BGMI ownership evidence.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function BgmiOwnershipReviewPage() {
  const client = await createClient();

  try {
    await requireSuperAdmin(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return (
        <div className="min-h-[70vh] bg-arena-950 text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              BGMI ownership review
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
              BGMI ownership review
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

  const queue = await listPendingBgmiOwnershipCases(client, 50);
  const evidenceByCase = new Map<
    string,
    Awaited<ReturnType<typeof listCaseEvidenceForReview>>
  >();
  for (const item of queue) {
    evidenceByCase.set(item.case_id, await listCaseEvidenceForReview(client, item.case_id));
  }

  return (
    <div className="min-h-[70vh] bg-arena-950 text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-accent-300 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
          Control Center
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          BGMI ownership review
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Compare private evidence with the immutable claimed Player ID. Approvals are manual and
          auditable. This is not official BGMI endorsement. Bulk approve is not available.
        </p>
        <div className="mt-6">
          <AdminNav />
        </div>

        {queue.length === 0 ? (
          <div
            className="mt-8 rounded-none border border-dashed border-white/15 bg-arena-900/60 p-6"
            role="status"
          >
            <p className="text-sm font-semibold text-white">No pending submissions</p>
            <p className="mt-1 text-sm text-slate-400">
              When players submit ownership evidence, cases appear here for review.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <p className="text-sm text-slate-400">
              {queue.length} pending case{queue.length === 1 ? "" : "s"}
            </p>
            {queue.map((item) => (
              <ReviewCaseCard
                key={item.case_id}
                item={item}
                evidence={evidenceByCase.get(item.case_id) ?? []}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
