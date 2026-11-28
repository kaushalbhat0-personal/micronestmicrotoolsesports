// Homepage discovery pathways for launch audiences: players, teams, organisers,
// tournaments. Organizations and brands are deferred (P22 visibility gate).

import Link from "next/link";
import type { Route } from "next";
import { MarketingSection } from "./section";

type Pathway = {
  seed: string;
  name: string;
  tag: string;
  copy: string;
  href: Route;
  action: string;
};

const pathways: Array<Pathway> = [
  {
    seed: "01",
    name: "Players",
    tag: "Ownership-reviewed registry",
    copy: "Consent-first discovery for competitive athletes. Share identity anytime; registry listing needs approved BGMI ownership.",
    href: "/players",
    action: "Browse players",
  },
  {
    seed: "02",
    name: "Teams",
    tag: "FRAGIX player rosters",
    copy: "Build squads from real FRAGIX player accounts — search platform players, never invent placeholder identities.",
    href: "/teams",
    action: "View teams",
  },
  {
    seed: "03",
    name: "Tournaments",
    tag: "Community discovery",
    copy: "Discover community circuits and cups. FRAGIX lists tournaments for discovery — it does not host brackets or escrow prizes.",
    href: "/tournaments",
    action: "Browse tournaments",
  },
  {
    seed: "04",
    name: "Organisers",
    tag: "Tournament hosts",
    copy: "Independent event operators who publish community tournaments. Organiser status is self-declared until review confirms it.",
    href: "/organizers",
    action: "Browse organisers",
  },
];

export function AudiencePathways() {
  return (
    <MarketingSection
      id="discovery"
      eyebrow="Launch pathways"
      title="Built for players and tournament organisers"
      lede="Create identity, discover teammates, list community tournaments, and compete — without predatory barriers or platform lock-in."
    >
      <ul className="divide-y divide-ink-900/10 border-y-2 border-ink-900">
        {pathways.map((pathway) => (
          <li
            key={pathway.seed}
            className="grid gap-2 py-5 sm:grid-cols-[3rem_10rem_1fr_auto] sm:items-center sm:gap-6"
          >
            <span aria-hidden="true" className="font-display text-2xl font-extrabold text-accent-600">
              {pathway.seed}
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h3 className="font-display text-xl font-extrabold tracking-tight uppercase">
                {pathway.name}
              </h3>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.16em] text-ink-600 uppercase">
                {pathway.tag}
              </p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-600 sm:text-base">
                {pathway.copy}
              </p>
            </div>
            <Link
              href={pathway.href}
              className="inline-flex min-h-[44px] items-center text-sm font-bold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 sm:justify-self-end"
            >
              {pathway.action}
              <span aria-hidden="true" className="ml-1">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </MarketingSection>
  );
}
