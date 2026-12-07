// Dedicated organiser pathway (P25.1). Current capabilities only.

import type { Route } from "next";
import { MarketingCTA } from "./cta-button";
import { MarketingSection } from "./section";

export function OrganiserPathway() {
  return (
    <MarketingSection
      id="organisers"
      eyebrow="For tournament organisers"
      title="Your tournament. Your rules. Your arena."
      lede="Bring your community together. Create your tournament presence and build the next competitive experience with FRAGIX."
    >
      <ul className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Create your organiser identity",
            copy: "Independent operators and community hosts can set up an organiser presence without needing an esports organisation.",
          },
          {
            title: "List competitions",
            copy: "Publish tournament listings for players to discover. FRAGIX helps people find your event — it does not run the bracket for you.",
          },
          {
            title: "Grow with the network",
            copy: "Reach competitive players building teams and profiles on FRAGIX as the ecosystem expands.",
          },
        ].map((item) => (
          <li key={item.title} className="border border-ink-900/10 bg-paper p-5">
            <h3 className="font-display text-base font-extrabold tracking-tight uppercase">
              {item.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{item.copy}</p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <MarketingCTA
          href={"/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as "/signup"}
        >
          Organise a tournament
        </MarketingCTA>
        <MarketingCTA href={"/login/organiser" as Route} variant="ghost-on-light">
          Organiser sign in
        </MarketingCTA>
        <MarketingCTA href="/organizers" variant="ghost-on-light">
          Browse organisers
        </MarketingCTA>
      </div>
    </MarketingSection>
  );
}
