import type { Metadata } from "next";
import type { Route } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ModerationDisabledNotice,
  ModerationQueueShell,
  ModerationSignInPrompt,
} from "./_components/moderation-states";

export const metadata: Metadata = {
  title: "Moderation workspace",
  description: "Review queue for tournament and organizer moderation (disabled).",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

async function ModerationIndex() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (user === null) {
    return <ModerationSignInPrompt />;
  }
  return (
    <>
      <div className="mt-6 rounded-none border border-white/10 bg-arena-900 p-4">
        <p className="text-sm font-semibold text-white">Operational Control Center</p>
        <p className="mt-1 text-sm text-slate-400">
          BGMI ownership review and platform metrics live in the Super Admin Control Center.
        </p>
        <p className="mt-3">
          <Link
            href={"/workspace/admin" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
          >
            Open Control Center
          </Link>
        </p>
      </div>
      <ModerationDisabledNotice />
      <nav aria-label="Moderation queues" className="mt-6">
        <ul className="grid gap-4">
          <li className="rounded-none border border-white/10 bg-arena-900 p-4">
            <Link
              href="/workspace/moderation/reports"
              className="text-base font-semibold text-white underline"
            >
              Report queue
            </Link>
            <p className="mt-1 text-sm text-slate-400">
              Tournament and organizer reports. Intake validation exists; review stays disabled.
            </p>
          </li>
          <li className="rounded-none border border-white/10 bg-arena-900 p-4">
            <Link
              href="/workspace/moderation/tournaments"
              className="text-base font-semibold text-white underline"
            >
              Tournament reviews
            </Link>
            <p className="mt-1 text-sm text-slate-400">
              Submitted listings awaiting moderator publish, return, or archival decisions.
            </p>
          </li>
          <li className="rounded-none border border-white/10 bg-arena-900 p-4">
            <Link
              href="/workspace/moderation/organizers"
              className="text-base font-semibold text-white underline"
            >
              Organizer verification
            </Link>
            <p className="mt-1 text-sm text-slate-400">
              Submitted organizers awaiting manual evidence review. No evidence intake exists yet.
            </p>
          </li>
          <li className="rounded-none border border-white/10 bg-arena-900 p-4">
            <Link
              href={"/workspace/moderation/bgmi-ownership" as Route}
              className="text-base font-semibold text-white underline"
            >
              BGMI ownership evidence
            </Link>
            <p className="mt-1 text-sm text-slate-400">
              Super-admin review of private BGMI ownership screenshots. Platform admins only.
            </p>
          </li>
        </ul>
      </nav>
      <ModerationQueueShell
        title="No review queue is operational"
        description="Queue tables, reviewer authority, and retention rules are awaiting owner decisions. This shell lists nothing and approves nothing."
      />
    </>
  );
}

export default function ModerationWorkspacePage() {
  return (
    <div className="min-h-[70vh] bg-arena-950 text-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-300 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
          Workspace
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
          Moderation workspace
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          Tournament and organizer review queues. Publishing, verification, and archival decisions
          stay disabled until reviewer authority and retention policy are approved.
        </p>
        <Suspense
          fallback={
            <p role="status" className="mt-6 text-sm text-slate-400">
              Loading moderation workspace…
            </p>
          }
        >
          <ModerationIndex />
        </Suspense>
      </div>
    </div>
  );
}
