// Community section without inflated claims (P25.1).
// No Discord CTA until a verified community destination exists.

import Link from "next/link";
import { MarketingSection } from "./section";

export function CommunityBand() {
  return (
    <MarketingSection
      id="community"
      tone="steel"
      eyebrow="Community"
      title="Competition brings us together."
      lede="From aspiring competitors to tournament organisers, FRAGIX is being built around the people who make esports happen."
    >
      <p className="max-w-2xl text-sm leading-relaxed text-ink-600">
        We are growing carefully — without fake member counts, invented success stories, or claims we
        cannot back. Join early, shape the arena, and help build the competitive network.
      </p>
      <p className="mt-6">
        <Link
          href="/players"
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Discover players
          <span aria-hidden="true" className="ml-1">
            →
          </span>
        </Link>
      </p>
    </MarketingSection>
  );
}
