// Deferred domains strip: organizations/brands stay labelled Planned for
// the player & organiser launch. No links, no CTAs, no dates. Static only.

import { MarketingSection } from "./section";

const planned: Array<{ name: string; scope: string }> = [
  { name: "Organizations", scope: "Public org discovery (deferred)" },
  { name: "Brands", scope: "Partnership discovery (deferred)" },
  { name: "Opportunities", scope: "Tryouts, roles and applications" },
  { name: "Mini games", scope: "Supporting competitive play" },
];

export function RoadmapStrip() {
  return (
    <MarketingSection
      id="roadmap"
      tone="arena"
      eyebrow="Later"
      title="Deferred for this launch — not sold as shipped"
      lede="These surfaces stay labelled until a later audience launch. Player, organiser, team and tournament discovery are live elsewhere on the site."
    >
      <ul className="grid gap-px overflow-hidden rounded-sm border border-white/15 bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
        {planned.map((item) => (
          <li key={item.name} className="bg-arena-950 p-6">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-display text-lg font-extrabold tracking-tight uppercase">
                {item.name}
              </span>
              <span className="inline-block rounded-sm border border-white/30 px-2 py-0.5 text-[11px] font-bold tracking-[0.12em] text-slate-300 uppercase">
                Planned
              </span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.scope}</p>
          </li>
        ))}
      </ul>
    </MarketingSection>
  );
}
