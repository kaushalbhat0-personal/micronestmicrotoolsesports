"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/workspace/admin", label: "Overview" },
  { href: "/workspace/admin/growth", label: "Growth" },
  { href: "/workspace/moderation/bgmi-ownership", label: "Ownership reviews" },
  { href: "/workspace/moderation/organizers", label: "Organiser verification" },
  { href: "/workspace/moderation/tournaments", label: "Tournament reviews" },
  { href: "/workspace/admin/activity", label: "Activity logs" },
  { href: "/workspace/admin/players", label: "Players" },
  { href: "/workspace/admin/collectibles", label: "Collectibles" },
  { href: "/workspace/admin/teams", label: "Teams" },
  { href: "/workspace/admin/organisers", label: "Organisers" },
  { href: "/workspace/admin/tournaments", label: "Tournaments" },
  { href: "/workspace/admin/settings", label: "Settings" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Control Center" className="border-b border-white/10">
      <ul className="flex gap-1 overflow-x-auto pb-px [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/workspace/admin"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href as Route}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] items-center rounded-none px-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                  active
                    ? "border-b-2 border-accent-600 text-white"
                    : "text-slate-300 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
