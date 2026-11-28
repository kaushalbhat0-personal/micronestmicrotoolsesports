// Homepage tournament showcase.
// FRAGIX discovers and promotes tournaments — it does not run brackets, live
// scoring, prize payouts, or prize escrow. Organiser details are self-declared.
//
// Homepage is static: example format cards only. Live listings live at /tournaments.

import { MarketingCTA } from "./cta-button";
import { MarketingSection } from "./section";

const examples: Array<{
  title: string;
  kind: string;
  rows: Array<{ label: string; value: string }>;
  note: string;
}> = [
  {
    title: "Community squad cup",
    kind: "Example tournament format",
    rows: [
      { label: "Game", value: "BGMI (Squad TPP)" },
      { label: "Region", value: "Regional circuit" },
      { label: "Entry", value: "Free / specified" },
      { label: "Organiser", value: "Community organiser (self-declared)" },
    ],
    note: "FRAGIX lists tournaments for discovery. We do not host brackets, hold prize funds, or certify organiser credentials.",
  },
  {
    title: "Regional scrim series",
    kind: "Example tournament format",
    rows: [
      { label: "Game", value: "BGMI Squad" },
      { label: "Region", value: "Regional circuit" },
      { label: "Eligibility", value: "Open grassroots rosters" },
      { label: "Organiser", value: "Community host (self-declared)" },
    ],
    note: "Example format for community scrims — open the directory for real listings.",
  },
];

export function TournamentShowcase() {
  return (
    <MarketingSection
      id="tournaments"
      eyebrow="Community & semi-pro circuits"
      title="Tournament directory"
      lede="Discover community cups and circuits. FRAGIX lists tournaments for discovery — we do not run brackets, live scoring, or prize escrow. Organiser details are self-declared."
    >
      <p
        role="status"
        className="border border-slate-light bg-steel-100 px-4 py-3 text-sm leading-relaxed text-steel-ink"
      >
        No tournaments are listed yet. Check back for upcoming community competitions, or browse the
        directory for newly published events.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <MarketingCTA href="/tournaments" variant="dark">
          Browse tournaments
        </MarketingCTA>
      </div>
      <ul className="mt-8 grid gap-px overflow-hidden border border-slate-light bg-slate-light lg:grid-cols-3">
        {examples.map((example) => (
          <li key={example.title} className="flex flex-col bg-paper p-6">
            <p className="text-[11px] font-bold tracking-[0.16em] text-ink-600 uppercase">
              Example format
            </p>
            <h3 className="font-display mt-2 text-lg font-extrabold tracking-tight uppercase">
              {example.title}
            </h3>
            <p className="mt-1 text-xs font-semibold tracking-wide text-ink-600 uppercase">
              {example.kind}
            </p>
            <dl className="mt-4 divide-y divide-ink-900/10 border-y border-ink-900/10">
              {example.rows.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-xs font-bold tracking-wide text-ink-600 uppercase">
                    {row.label}
                  </dt>
                  <dd className="min-w-0 truncate text-sm">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex-1 text-xs leading-relaxed text-ink-600">{example.note}</p>
          </li>
        ))}
      </ul>
    </MarketingSection>
  );
}
