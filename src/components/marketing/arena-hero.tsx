// Homepage hero: carbon arena band with a single-player sample showcase carousel.
// FRAGIX brand-first composition. Sample profiles are never real players and never
// scraped data. Static only: CTAs link to real routes.

import Link from "next/link";
import { siteConfig } from "@/config/site";
import { DemoPlayerShowcase } from "./demo-player-showcase";
import { MarketingCTA } from "./cta-button";

const trustMarkers: Array<string> = [
  "Share identity immediately",
  "Ownership review for registry",
  "Organise community tournaments",
];

export function ArenaHero() {
  return (
    <div className="bg-arena-950 w-full text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-12 lg:py-16">
        <div className="min-w-0">
          <p className="text-accent-300 flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
            <span aria-hidden="true" className="bg-accent-600 inline-block h-3 w-1" />
            {siteConfig.category} — players &amp; organisers
          </p>
          <h1 className="font-display mt-5 text-[clamp(2.75rem,8vw,4.5rem)] leading-[0.92] font-extrabold tracking-tight uppercase">
            {siteConfig.name}
          </h1>
          <p className="font-display mt-3 text-[clamp(1.25rem,3vw,1.75rem)] font-bold tracking-tight text-slate-100 uppercase">
            {siteConfig.tagline}
          </p>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Create your competitive player identity, share your card immediately, and get BGMI
            ownership reviewed for the public registry — or list community tournaments as an
            organiser. Opt-in only. Nothing is scraped.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <MarketingCTA href={"/signup?intent=player" as "/signup"}>Join as a player</MarketingCTA>
            <MarketingCTA href={"/signup?intent=organiser" as "/signup"} variant="ghost-on-dark">
              Join as an organiser
            </MarketingCTA>
          </div>
          <p className="mt-3">
            <Link
              href="/tournaments"
              className="inline-flex min-h-[44px] items-center text-sm font-bold text-slate-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Discover tournaments
              <span aria-hidden="true" className="ml-1">
                →
              </span>
            </Link>
          </p>
          <ul aria-label="Platform guarantees" className="mt-6 flex flex-wrap gap-2">
            {trustMarkers.map((marker) => (
              <li
                key={marker}
                className="bg-arena-900 inline-flex min-h-[28px] items-center border border-white/15 px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-slate-300 uppercase"
              >
                {marker}
              </li>
            ))}
          </ul>
        </div>

        <DemoPlayerShowcase />
      </div>
    </div>
  );
}
