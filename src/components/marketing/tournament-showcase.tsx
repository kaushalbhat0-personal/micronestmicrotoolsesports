// Homepage competition section (P25.1).
// FRAGIX discovers tournaments — it does not run brackets, live scoring, or escrow.
// Homepage stays honest: no invented live listings or counts.

import { MarketingCTA } from "./cta-button";
import { MarketingSection } from "./section";

export function TournamentShowcase() {
  return (
    <MarketingSection
      id="tournaments"
      tone="arena"
      eyebrow="Compete"
      title="The next match starts here."
      lede="Explore competitive opportunities, discover tournaments and follow the action as the FRAGIX ecosystem grows."
    >
      <p
        role="status"
        className="border border-white/15 bg-arena-900 px-4 py-3 text-sm leading-relaxed text-slate-300"
      >
        No tournaments listed yet. Check back as the competition grows — or browse the directory for
        newly published events.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <MarketingCTA href="/tournaments">Explore tournaments</MarketingCTA>
        <MarketingCTA
          href={"/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as "/signup"}
          variant="ghost-on-dark"
        >
          Create organiser workspace
        </MarketingCTA>
      </div>
      <p className="mt-6 max-w-2xl text-xs leading-relaxed text-slate-400">
        FRAGIX lists tournaments for discovery. We do not run brackets, hold prize funds, or claim
        official affiliation with any publisher or league.
      </p>
    </MarketingSection>
  );
}
