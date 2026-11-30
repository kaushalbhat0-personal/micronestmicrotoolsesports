import type { Metadata } from "next";
import { Suspense } from "react";
import { ArenaHero } from "@/components/marketing/arena-hero";
import { AudiencePathways } from "@/components/marketing/audience-pathways";
import { ClosingCTA } from "@/components/marketing/closing-cta";
import { CommunityBand } from "@/components/marketing/community-band";
import { EditorialGuides } from "@/components/marketing/editorial-guides";
import { OrganiserPathway } from "@/components/marketing/organiser-pathway";
import { ToolsShowcase } from "@/components/marketing/tools-showcase";
import { siteConfig } from "@/config/site";
import { buildMarketingCanonical } from "@/lib/canonical";
import {
  HomeTournamentShowcase,
  HomeTournamentShowcaseFallback,
} from "./_components/home-tournament-showcase";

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

// Competitive Arena homepage. Live tournament showcase streams after shell paint.
export default function HomePage() {
  return (
    <div className="marketing-sharp">
      <ArenaHero />
      <AudiencePathways />
      <Suspense fallback={<HomeTournamentShowcaseFallback />}>
        <HomeTournamentShowcase />
      </Suspense>
      <OrganiserPathway />
      <CommunityBand />
      <EditorialGuides />
      <ToolsShowcase />
      <ClosingCTA />
    </div>
  );
}
