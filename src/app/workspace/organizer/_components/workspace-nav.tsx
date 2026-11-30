import Link from "next/link";
import type { Route } from "next";

export function OrganiserWorkspaceNav({
  organizerId,
  active = "overview",
}: {
  organizerId?: string;
  active?: "overview" | "tournaments";
}) {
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

  function tabClass(isActive: boolean): string {
    return isActive
      ? "inline-flex min-h-[44px] items-center border-b-2 border-accent-600 px-3 text-sm font-semibold text-white"
      : "inline-flex min-h-[44px] items-center border-b-2 border-transparent px-3 text-sm font-semibold text-slate-300 hover:text-white";
  }

  return (
    <nav aria-label="Organiser workspace" className="mt-6">
      <ul className="-mx-1 flex flex-wrap gap-1 overflow-x-auto border-b border-white/10 pb-0">
        <li className="shrink-0">
          <Link
            href={overviewHref}
            className={tabClass(active === "overview")}
            aria-current={active === "overview" ? "page" : undefined}
          >
            Overview
          </Link>
        </li>
        <li className="shrink-0">
          <Link
            href={tournamentsHref}
            className={tabClass(active === "tournaments")}
            aria-current={active === "tournaments" ? "page" : undefined}
          >
            Tournaments
          </Link>
        </li>
        {forthcoming.map((item) => (
          <li key={item.id} className="shrink-0">
            <span
              title={item.note}
              aria-disabled="true"
              className="inline-flex min-h-[44px] cursor-not-allowed items-center px-3 text-sm text-slate-500"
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
