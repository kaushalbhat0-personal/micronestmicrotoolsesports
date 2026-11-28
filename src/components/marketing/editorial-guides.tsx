// Homepage editorial showcase.
// Homepage does not fetch articles. Cards below are example resources;
// published stories appear only in the news directory (/news).

import Link from "next/link";
import { MarketingCTA } from "./cta-button";
import { MarketingSection } from "./section";

const guides: Array<{
  kind: string;
  title: string;
  copy: string;
  action: string;
}> = [
  {
    kind: "Organiser blueprint",
    title: "Grassroots tournament rulebook & dispute protocols",
    copy: "Rulebook structures, match-review workflows, and referee escalation for community leagues.",
    action: "Browse news",
  },
  {
    kind: "Game brief",
    title: "BGMI balance analysis & vehicle mechanics",
    copy: "How vehicle durability and rotation speed shift competitive play across Erangel.",
    action: "Browse news",
  },
  {
    kind: "Template",
    title: "Contract checklist for semi-pro mobile rosters",
    copy: "Prize splits, scrim commitments, and exit terms for players and managers.",
    action: "Browse news",
  },
  {
    kind: "Privacy guide",
    title: "Consent & directory opt-in",
    copy: "Why discoverability is opt-in — and how players can leave the public registry.",
    action: "Browse news",
  },
];

export function EditorialGuides() {
  return (
    <MarketingSection
      id="editorial"
      tone="steel"
      eyebrow="Guides & resources"
      title="Esports editorial & operational guides"
      lede="Reference resources for organisers and players. Published stories appear in the news directory — these cards are examples, not live articles or legal advice."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <MarketingCTA href="/news" variant="dark">
          Open news & guides
        </MarketingCTA>
      </div>
      <ul className="mt-8 grid gap-px overflow-hidden border border-slate-light bg-slate-light sm:grid-cols-2">
        {guides.map((guide) => (
          <li key={guide.title} className="flex flex-col bg-paper p-6">
            <p className="text-[11px] font-bold tracking-[0.16em] text-ink-600 uppercase">
              Example resource
            </p>
            <p className="mt-2 text-xs font-semibold tracking-wide text-ink-600 uppercase">
              {guide.kind}
            </p>
            <h3 className="mt-1 text-base font-bold leading-snug">{guide.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-600">{guide.copy}</p>
            <Link
              href="/news"
              className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
              aria-label={`${guide.action}: ${guide.title} (opens the news directory)`}
            >
              {guide.action}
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
