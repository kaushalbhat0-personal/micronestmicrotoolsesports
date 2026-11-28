// P22.1 / P22.2 single-player sample carousel — static markup + pure index helpers.
// No browser, no network.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_SHOWCASE_PLAYERS, wrapShowcaseIndex } from "@/config/demo-players";
import { DemoPlayerShowcase } from "./demo-player-showcase";
import { ArenaHero } from "./arena-hero";

describe("wrapShowcaseIndex", () => {
  it("loops forward and backward across four slides", () => {
    expect(wrapShowcaseIndex(0, 1, 4)).toBe(1);
    expect(wrapShowcaseIndex(3, 1, 4)).toBe(0);
    expect(wrapShowcaseIndex(0, -1, 4)).toBe(3);
    expect(wrapShowcaseIndex(2, -1, 4)).toBe(1);
  });
});

describe("DemoPlayerShowcase — initial single-card carousel", () => {
  const html = renderToStaticMarkup(<DemoPlayerShowcase />);

  it("starts on DEMO_IGL with SAMPLE label and In-Game Leader role", () => {
    expect(html).toContain("DEMO_IGL");
    expect(html).toContain("In-Game Leader");
    expect(html).toContain(">SAMPLE<");
    expect(html).toContain("BGMI");
    expect(html).toContain("India");
    expect(html).toContain("Sample profile");
    expect(html).toContain("%2Fassets%2Fdemo-players%2Fdemo-igl.webp");
  });

  it("does not render a simultaneous four-card grid", () => {
    expect(html).not.toContain("sm:grid-cols-2");
    expect(html).not.toContain("lg:grid-cols-4");
    // Exactly one player article/card is rendered; other handles appear only as pagination labels.
    expect(html.match(/aria-label="Sample profile /g)).toHaveLength(1);
    expect(html).toContain('aria-label="Sample profile DEMO_IGL"');
    expect(html).not.toContain('aria-label="Sample profile DEMO_ASSAULTER"');
    expect(html).not.toContain("%2Fassets%2Fdemo-players%2Fdemo-assaulter.webp");
  });

  it("exposes accessible prev/next and pagination controls for all four players", () => {
    expect(html).toContain('aria-label="Previous sample player"');
    expect(html).toContain('aria-label="Next sample player"');
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="tablist"');
    for (const player of DEMO_SHOWCASE_PLAYERS) {
      expect(html).toContain(`aria-label="Show ${player.handle}"`);
    }
    expect(html).toContain('aria-selected="true"');
  });

  it("keeps pagination indicators touch-friendly", () => {
    expect(html).toContain("min-h-[44px]");
    expect(html).toContain("min-w-[44px]");
  });
});

describe("ArenaHero — CTAs preserved with carousel showcase", () => {
  const html = renderToStaticMarkup(<ArenaHero />);

  it("keeps player and organiser signup CTAs plus tournament discovery", () => {
    expect(html).toContain("Join as a player");
    expect(html).toContain("Join as an organiser");
    expect(html).toContain("Discover tournaments");
    expect(html).toContain("/signup?intent=player");
    expect(html).toContain("/signup?intent=organiser");
    expect(html).toContain('href="/tournaments"');
  });

  it("embeds the single-player carousel, not a four-up grid", () => {
    expect(html).toContain("DEMO_IGL");
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).not.toContain("lg:grid-cols-4");
  });
});

describe("demo role copy (P22.1)", () => {
  it("uses the approved role labels for each slide", () => {
    expect(DEMO_SHOWCASE_PLAYERS.map((p) => [p.handle, p.roleLabel])).toEqual([
      ["DEMO_IGL", "In-Game Leader"],
      ["DEMO_ASSAULTER", "Entry Fragger"],
      ["DEMO_SNIPER", "Long-Range Specialist"],
      ["DEMO_SUPPORT", "Team Support"],
    ]);
  });
});
