// Site footer: arena band with brand, route index, honest availability
// statement and legal disclaimer. Links point exclusively at shipped routes.

import Link from "next/link";
import type { Route } from "next";
import { FragixLogo } from "@/components/brand/fragix-logo";
import { siteConfig } from "@/config/site";

const footerLinks = [
  { href: "/", label: "Home" },
  { href: "/players", label: "Players" },
  { href: "/teams", label: "Teams" },
  { href: "/organizers", label: "Organisers" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/news", label: "News & guides" },
  { href: "/tools", label: "Tools" },
  { href: "/tools/prize-pool-splitter", label: "Prize Pool Splitter" },
  { href: "/tools/roster-slot-builder", label: "Roster & Slot Builder" },
  { href: "/tools/tiebreak-qualifier", label: "Tie-Break & Qualification Simulator" },
  { href: "/campaigns/bgmi-season", label: "Create your player card" },
  { href: "/about", label: `About ${siteConfig.name}` },
  { href: "/settings/analytics", label: "Analytics preference" },
  { href: "/signup?intent=player", label: "Join FRAGIX as a player" },
  { href: "/login", label: "Player sign in" },
  { href: "/signup?intent=organiser&next=%2Fonboarding%2Forganiser", label: "Organise a tournament" },
  { href: "/login/organiser", label: "Organiser sign in" },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-arena-950 w-full text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <FragixLogo size="md" alt="" className="shrink-0" />
              <div>
                <p className="font-display text-lg font-extrabold tracking-tight uppercase">
                  {siteConfig.name}
                </p>
                <p className="mt-1 text-xs font-bold tracking-[0.16em] text-accent-300 uppercase">
                  {siteConfig.tagline}
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              A competitive esports platform connecting players, teams and tournament organisers —
              starting with BGMI.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Live today: players, teams, organisers, tournaments, news and private browser tools.
              Organisation and brand discovery arrives in a later release.
            </p>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-400">
              {siteConfig.name} is an independent community network. BGMI (Battlegrounds Mobile
              India) is a registered trademark of KRAFTON, Inc. {siteConfig.name} is not affiliated
              with, sponsored by, or endorsed by KRAFTON, Inc. or any official tournament body.
              Tournament listings are self-declared. Player discovery may show an ownership-reviewed
              badge when applicable.
            </p>
          </div>
          <nav aria-label="Footer" className="min-w-0">
            <p className="text-xs font-bold tracking-[0.18em] text-slate-400 uppercase">Explore</p>
            <ul className="mt-3 flex flex-col">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href as Route}
                    className="inline-flex min-h-[44px] items-center rounded-none text-sm font-semibold text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-1 border-t border-white/15 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
          </p>
          <p>Only players who choose to be discoverable appear in player discovery.</p>
        </div>
      </div>
    </footer>
  );
}
