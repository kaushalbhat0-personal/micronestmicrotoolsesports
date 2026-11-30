// Homepage hero: carbon arena band with a single-player fictional showcase.
// Competition-led brand composition (P25.1). Static only: CTAs link to real routes.

import Link from "next/link";
import { siteConfig } from "@/config/site";
import { DemoPlayerShowcase } from "./demo-player-showcase";
import { MarketingCTA } from "./cta-button";

export function ArenaHero() {
  return (
    <div className="bg-arena-950 w-full text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-12 lg:py-16">
        <div className="min-w-0">
          <p className="text-accent-300 flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
            <span aria-hidden="true" className="bg-accent-600 inline-block h-3 w-1" />
            {siteConfig.category}
          </p>
          <p className="font-display mt-5 text-[clamp(1.75rem,5vw,2.5rem)] leading-[0.95] font-extrabold tracking-tight text-white uppercase">
            {siteConfig.name}
          </p>
          <p className="mt-2 text-xs font-bold tracking-[0.18em] text-slate-400 uppercase">
            {siteConfig.tagline}
          </p>
          <h1 className="font-display mt-5 text-[clamp(2.25rem,7vw,3.75rem)] leading-[0.92] font-extrabold tracking-tight uppercase">
            Your game. Your identity. Your arena.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            A competitive home for players, teams and tournament organisers. Build your presence,
            discover competitions and bring your next tournament to life.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <MarketingCTA href={"/signup?intent=player" as "/signup"}>Join as a player</MarketingCTA>
            <MarketingCTA
              href={
                "/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as "/signup"
              }
              variant="ghost-on-dark"
            >
              Create organiser workspace
            </MarketingCTA>
          </div>
          <p className="mt-3">
            <Link
              href="/tournaments"
              className="inline-flex min-h-[44px] items-center text-sm font-bold text-slate-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Explore tournaments
              <span aria-hidden="true" className="ml-1">
                →
              </span>
            </Link>
          </p>
        </div>

        <DemoPlayerShowcase />
      </div>
    </div>
  );
}
