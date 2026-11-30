// Homepage competition section (presentational).
// Live data is fetched by the homepage route shell — marketing never imports
// Supabase clients or tournament readers.

import { TournamentCard } from "@/app/tournaments/_components/tournament-card";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import { MarketingCTA } from "./cta-button";
import { MarketingSection } from "./section";

export function TournamentShowcaseView({
  cards,
  loadFailed = false,
}: {
  cards: ReadonlyArray<PublicTournamentCard>;
  loadFailed?: boolean;
}) {
  return (
    <MarketingSection
      id="tournaments"
      tone="arena"
      eyebrow="Compete"
      title="The next match starts here."
      lede="Explore competitive opportunities, discover tournaments and follow the action as the FRAGIX ecosystem grows."
    >
      {loadFailed ? (
        <p
          role="alert"
          className="border border-white/15 bg-arena-900 px-4 py-3 text-sm leading-relaxed text-slate-300"
        >
          Tournament listings are temporarily unavailable. Browse the directory to try again.
        </p>
      ) : cards.length === 0 ? (
        <p
          role="status"
          className="border border-white/15 bg-arena-900 px-4 py-3 text-sm leading-relaxed text-slate-300"
        >
          No tournaments listed yet. Check back as the competition grows — or browse the directory
          for newly published events.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <li key={card.slug} className="min-w-0">
              <TournamentCard card={card} compact />
            </li>
          ))}
        </ul>
      )}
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

/** @deprecated Prefer TournamentShowcaseView — kept for older imports. */
export function TournamentShowcase() {
  return <TournamentShowcaseView cards={[]} />;
}
