import Link from "next/link";
import type { Route } from "next";

export function WorkspaceSignInPrompt() {
  return (
    <div className="mt-6 border border-slate-200 bg-white p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Sign in required
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Sign in to manage your organiser profiles and tournament drafts.
      </p>
      <Link
        href={"/login?next=/workspace/organizer" as Route}
        className="mt-4 inline-flex min-h-[44px] items-center bg-slate-900 px-4 text-sm font-medium text-white"
      >
        Log in
      </Link>
    </div>
  );
}

export function WorkspaceUnavailable() {
  return (
    <div role="alert" className="mt-6 border border-slate-200 bg-white p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Organiser workspace unavailable
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Could not load your organiser workspace. Please try again.
      </p>
    </div>
  );
}

export function WorkspaceEmptyOrganizers() {
  return (
    <div className="mt-6 border border-slate-200 bg-white p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        No organiser profiles yet
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Organiser publishing is disabled in this phase while ownership, verification and moderation
        boundaries await decisions. New organiser profiles cannot be saved yet.
      </p>
      <p className="mt-3 text-sm text-slate-600">
        You can still browse public tournament listings and prepare your competitive player
        identity.
      </p>
      <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="/tournaments"
          className="inline-flex min-h-[44px] items-center bg-slate-900 px-4 text-sm font-medium text-white"
        >
          Browse tournaments
        </Link>
        <Link
          href="/organizers"
          className="inline-flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-medium text-slate-900"
        >
          View organiser directory
        </Link>
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="mt-6" aria-hidden="true">
      <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
      <div className="mt-4 h-24 animate-pulse rounded-lg bg-slate-100" />
    </div>
  );
}
