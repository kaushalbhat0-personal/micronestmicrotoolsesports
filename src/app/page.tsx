import type { Metadata } from "next";
import { ArenaHero } from "@/components/marketing/arena-hero";
import { AudiencePathways } from "@/components/marketing/audience-pathways";
import { ClosingCTA } from "@/components/marketing/closing-cta";
import { EditorialGuides } from "@/components/marketing/editorial-guides";
import { ToolsShowcase } from "@/components/marketing/tools-showcase";
import { TournamentShowcase } from "@/components/marketing/tournament-showcase";
import { siteConfig } from "@/config/site";
import { buildMarketingCanonical } from "@/lib/canonical";

const homeCanonical = buildMarketingCanonical("/");

export const metadata: Metadata = {
  title: siteConfig.tagline,
  description: siteConfig.description,
  ...(homeCanonical === undefined
    ? {}
    : { alternates: { canonical: homeCanonical } }),
  openGraph: {
    type: "website",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    ...(homeCanonical === undefined ? {} : { url: homeCanonical }),
    // No OG images until an approved brand asset ships (interim mark only).
  },
};

// Competitive Arena homepage: fully static server-component composition.
// No data fetching (marketing layer never touches Supabase), no fabricated
// listings. Signup CTAs are intentional. Every other CTA links to a real
// application route; tournament/editorial sections use labelled specimens.
export default function HomePage() {
  return (
    <div className="marketing-sharp">
      <ArenaHero />
      <AudiencePathways />
      <TournamentShowcase />
      <EditorialGuides />
      <ToolsShowcase />
      <ClosingCTA />
    </div>
  );
}
