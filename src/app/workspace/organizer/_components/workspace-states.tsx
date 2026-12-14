import Link from "next/link";
import type { Route } from "next";

export function WorkspaceSignInPrompt() {
  return (
    <div className="mt-6 border border-white/10 bg-arena-900 p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Sign in required
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Sign in to manage your organiser profiles and workspace.
      </p>
      <Link
        href={"/login/organiser?next=/workspace/organizer" as Route}
        className="mt-4 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
      >
        Log in
      </Link>
    </div>
  );
}

export function WorkspaceUnavailable() {
  return (
    <div role="alert" className="mt-6 border border-white/10 bg-arena-900 p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Organiser workspace unavailable
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Could not load your organiser workspace. Please try again.
      </p>
    </div>
  );
}

export function WorkspacePlayerPortalOnly() {
  return (
    <div className="mt-6 border border-white/10 bg-arena-900 p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Organiser workspace only
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Player accounts stay in the player portal. This workspace is for tournament
        organiser accounts.
      </p>
      <Link
        href={"/workspace/player" as Route}
        className="mt-4 inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
      >
        Player home
      </Link>
    </div>
  );
}

export function WorkspaceEmptyOrganizers() {
  return (
    <div className="mt-6 border border-dashed border-white/20 bg-arena-900 p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        No organiser profiles yet
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Create an organiser to open your FRAGIX workspace. You become the owner automatically.
        Tournament publication stays under moderator review later.
      </p>
      <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={"/onboarding/organiser" as Route}
          className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
        >
          Create organiser
        </Link>
        <Link
          href="/tournaments"
          className="inline-flex min-h-[44px] items-center border border-white/20 px-4 text-sm font-semibold text-white hover:border-accent-600"
        >
          Browse tournaments
        </Link>
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="mt-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading organiser workspace</span>
      <div className="h-4 w-48 animate-pulse bg-white/10" />
      <div className="mt-4 h-24 animate-pulse bg-white/5" />
      <div className="mt-3 h-24 animate-pulse bg-white/5" />
    </div>
  );
}
