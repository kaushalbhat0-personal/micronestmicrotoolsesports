import Link from "next/link";
import type { ReactNode } from "react";

function Panel({
  title,
  children,
  action,
  role,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role}
      className="mt-6 border border-slate-200 bg-paper px-5 py-10 text-center sm:px-8"
    >
      <div className="mx-auto mb-4 h-0.5 w-12 bg-accent-600" aria-hidden="true" />
      <h2 className="font-display text-xl font-extrabold tracking-tight uppercase text-ink-900">
        {title}
      </h2>
      <div className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">{children}</div>
      {action !== undefined ? <div className="mt-6 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

function PrimaryAction({ href, children }: { href: "/tournaments" | string; children: ReactNode }) {
  return (
    <Link
      href={href as "/tournaments"}
      className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
    >
      {children}
    </Link>
  );
}

export function TournamentsNoMatchState() {
  return (
    <Panel
      title="No tournaments match"
      action={<PrimaryAction href="/tournaments">Reset filters</PrimaryAction>}
    >
      This filter combination is not available. Try a different game, region, or status.
    </Panel>
  );
}

export function TournamentsUnavailableState() {
  return (
    <Panel
      role="alert"
      title="Tournaments temporarily unavailable"
      action={<PrimaryAction href="/tournaments">Try again</PrimaryAction>}
    >
      Could not load tournaments right now. Please try again in a moment.
    </Panel>
  );
}

export function TournamentsEmptyState({ hasActiveFilters }: { hasActiveFilters: boolean }) {
  return (
    <Panel
      title={hasActiveFilters ? "No matching tournaments" : "No tournaments listed yet"}
      action={
        hasActiveFilters ? (
          <PrimaryAction href="/tournaments">Clear filters</PrimaryAction>
        ) : (
          <PrimaryAction href="/tournaments">Browse all tournaments</PrimaryAction>
        )
      }
    >
      {hasActiveFilters
        ? "No tournaments match these filters. Widen your search or clear filters to see more."
        : "Check back as the competition grows — newly published tournaments will appear here."}
    </Panel>
  );
}
