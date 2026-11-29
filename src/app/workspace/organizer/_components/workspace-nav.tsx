import Link from "next/link";
import type { Route } from "next";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", href: "/workspace/organizer", status: "active" as const },
  {
    id: "tournaments",
    label: "Tournaments",
    href: null,
    status: "forthcoming" as const,
    note: "Tournament management arrives in a later milestone",
  },
  {
    id: "registrations",
    label: "Registrations",
    href: null,
    status: "forthcoming" as const,
    note: "Native registration inbox is not available yet",
  },
  {
    id: "insights",
    label: "Insights",
    href: null,
    status: "forthcoming" as const,
    note: "Organiser insights arrive after analytics wiring",
  },
  {
    id: "profile",
    label: "Profile",
    href: null,
    status: "forthcoming" as const,
    note: "Organiser profile editing is not enabled yet",
  },
  {
    id: "settings",
    label: "Settings",
    href: null,
    status: "forthcoming" as const,
    note: "Workspace settings are not available yet",
  },
] as const;

export function OrganiserWorkspaceNav({ organizerId }: { organizerId?: string }) {
  const overviewHref = (
    organizerId
      ? `/workspace/organizer?organizer=${encodeURIComponent(organizerId)}`
      : "/workspace/organizer"
  ) as Route;

  return (
    <nav aria-label="Organiser workspace" className="mt-6">
      <ul className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {NAV_ITEMS.map((item) => {
          if (item.status === "active") {
            return (
              <li key={item.id}>
                <Link
                  href={overviewHref}
                  aria-current="page"
                  className="inline-flex min-h-[44px] items-center border-b-2 border-accent-600 px-3 text-sm font-semibold text-slate-900"
                >
                  {item.label}
                </Link>
              </li>
            );
          }
          return (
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
          );
        })}
      </ul>
    </nav>
  );
}
