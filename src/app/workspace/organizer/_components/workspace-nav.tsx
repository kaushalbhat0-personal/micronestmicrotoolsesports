import Link from "next/link";
import type { Route } from "next";

export function OrganiserWorkspaceNav({ organizerId }: { organizerId?: string }) {
  const overviewHref = (
    organizerId
      ? `/workspace/organizer?organizer=${encodeURIComponent(organizerId)}`
      : "/workspace/organizer"
  ) as Route;
  const tournamentsHref = (
    organizerId
      ? `/workspace/organizer/tournaments?organizer=${encodeURIComponent(organizerId)}`
      : "/workspace/organizer/tournaments"
  ) as Route;

  const forthcoming = [
    {
      id: "registrations",
      label: "Registrations",
      note: "Native registration inbox is not available yet",
    },
    {
      id: "insights",
      label: "Insights",
      note: "Organiser insights arrive after analytics wiring",
    },
    {
      id: "profile",
      label: "Profile",
      note: "Organiser profile editing is not enabled yet",
    },
    {
      id: "settings",
      label: "Settings",
      note: "Workspace settings are not available yet",
    },
  ] as const;

  return (
    <nav aria-label="Organiser workspace" className="mt-6">
      <ul className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <li>
          <Link
            href={overviewHref}
            className="inline-flex min-h-[44px] items-center border-b-2 border-accent-600 px-3 text-sm font-semibold text-slate-900"
          >
            Overview
          </Link>
        </li>
        <li>
          <Link
            href={tournamentsHref}
            className="inline-flex min-h-[44px] items-center px-3 text-sm font-semibold text-slate-700 underline-offset-4 hover:underline"
          >
            Tournaments
          </Link>
        </li>
        {forthcoming.map((item) => (
          <li key={item.id}>
            <span
              title={item.note}
              aria-disabled="true"
              className="inline-flex min-h-[44px] cursor-not-allowed items-center px-3 text-sm text-slate-400"
            >
              {item.label}
              <span className="sr-only"> — forthcoming</span>
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
