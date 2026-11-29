import Link from "next/link";
import type { Route } from "next";

export function WorkspaceSignInPrompt() {
  return (
    <div className="mt-6 border border-slate-200 bg-white p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Sign in required
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Sign in to manage your organiser profiles and workspace.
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
        Create an organiser to open your FRAGIX workspace. You become the owner automatically.
        Tournament publication stays under moderator review later.
      </p>
      <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={"/onboarding/organiser" as Route}
          className="inline-flex min-h-[44px] items-center bg-slate-900 px-4 text-sm font-medium text-white"
        >
          Create organiser
        </Link>
        <Link
          href="/tournaments"
          className="inline-flex min-h-[44px] items-center border border-slate-300 px-4 text-sm font-medium text-slate-900"
        >
          Browse tournaments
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
