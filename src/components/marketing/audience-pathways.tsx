// Homepage product pillars: Compete / Build / Connect (P25.1).
// Organizations and brands remain deferred from public discovery.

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
    name: "Compete",
    tag: "Tournaments & teams",
    copy: "Discover competitions, find teammates and follow the action as the FRAGIX ecosystem grows.",
    href: "/teams",
    action: "Discover teams",
  },
  {
    seed: "02",
    name: "Build your presence",
    tag: "Player identity",
    copy: "Create your player profile, share your card and establish yourself in the competitive network.",
    href: "/signup?intent=player" as Route,
    action: "Join FRAGIX as a player",
  },
  {
    seed: "03",
    name: "Connect",
    tag: "Players & organisers",
    copy: "Bring players, teams and tournament organisers together in one competitive home.",
    href: "/players",
    action: "Browse players",
  },
  {
    seed: "04",
    name: "Host",
    tag: "Tournament organisers",
    copy: "Create your organiser presence, get verified, and submit listings for moderator review.",
    href: "/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as Route,
    action: "Organise a tournament",
  },
];

export function AudiencePathways() {
  return (
    <MarketingSection
      id="pillars"
      eyebrow="How FRAGIX works"
      title="Competition connects everything"
      lede="Players build presence. Teams assemble. Organisers list competitions. FRAGIX is the arena that ties it together."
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
