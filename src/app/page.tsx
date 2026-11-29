import type { Metadata } from "next";
import { ArenaHero } from "@/components/marketing/arena-hero";
import { AudiencePathways } from "@/components/marketing/audience-pathways";
import { ClosingCTA } from "@/components/marketing/closing-cta";
import { CommunityBand } from "@/components/marketing/community-band";
import { EditorialGuides } from "@/components/marketing/editorial-guides";
import { OrganiserPathway } from "@/components/marketing/organiser-pathway";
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
  },
};

// Competitive Arena homepage: static marketing composition (P25.1).
// No fabricated listings, member counts, or official affiliations.
export default function HomePage() {
  return (
    <div className="marketing-sharp">
      <ArenaHero />
      <AudiencePathways />
      <TournamentShowcase />
      <OrganiserPathway />
      <CommunityBand />
      <EditorialGuides />
      <ToolsShowcase />
      <ClosingCTA />
    </div>
  );
}
