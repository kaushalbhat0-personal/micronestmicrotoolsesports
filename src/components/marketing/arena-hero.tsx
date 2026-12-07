// Homepage hero: carbon arena band with FRAGIX identity + player spotlight.
// Competition-led brand composition. CTAs link only to real routes.
// Spotlight slot is injected by the page (server-fetched registry players).

import Link from "next/link";
import type { ReactNode } from "react";
import type { Route } from "next";
import { FragixLogo } from "@/components/brand/fragix-logo";
import { siteConfig } from "@/config/site";
import { MarketingCTA } from "./cta-button";
import { VerifiedPlayerSpotlightView } from "./verified-player-spotlight";

export function ArenaHero({
  spotlight = <VerifiedPlayerSpotlightView players={[]} />,
}: {
  spotlight?: ReactNode;
}) {
  return (
    <div className="bg-arena-950 w-full text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-12 lg:py-16">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <FragixLogo size="md" alt="" className="shrink-0" />
            <div>
              <p className="text-accent-300 flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
                <span aria-hidden="true" className="bg-accent-600 inline-block h-3 w-1" />
                {siteConfig.category}
              </p>
              <p className="font-display mt-1 text-[clamp(1.75rem,5vw,2.5rem)] leading-[0.95] font-extrabold tracking-tight text-white uppercase">
                {siteConfig.name}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs font-bold tracking-[0.18em] text-silver-400 uppercase">
            {siteConfig.tagline}
          </p>
          <h1 className="font-display mt-5 text-[clamp(2.25rem,7vw,3.75rem)] leading-[0.92] font-extrabold tracking-tight uppercase">
            Your game. Your identity. Your arena.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            A competitive home for players, teams and tournament organisers. Discover live
            competitions, build your presence, and find your next match on FRAGIX.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <MarketingCTA href="/tournaments">Explore tournaments</MarketingCTA>
            <MarketingCTA href="/players" variant="ghost-on-dark">
              Discover players
            </MarketingCTA>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            Join FRAGIX as a player?{" "}
            <Link
              href={"/signup?intent=player" as Route}
              className="font-semibold text-silver-100 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Join FRAGIX as a player
            </Link>
            . Looking to host?{" "}
            <Link
              href={
                "/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as Route
              }
              className="font-semibold text-silver-100 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Organise a tournament
            </Link>
            .
          </p>
        </div>

        {spotlight}
      </div>
    </div>
  );
}
