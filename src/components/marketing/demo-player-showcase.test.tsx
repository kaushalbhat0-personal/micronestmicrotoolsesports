// P25.1 single-player fictional showcase carousel — static markup + pure index helpers.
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

  it("starts on ARJUN with FICTIONAL disclosure and In-Game Leader role", () => {
    expect(html).toContain("ARJUN");
    expect(html).toContain("In-Game Leader");
    expect(html).toContain(">FICTIONAL<");
    expect(html).toContain("BGMI");
    expect(html).toContain("India");
    expect(html).toContain("Fictional showcase profile");
    expect(html).toContain("%2Fassets%2Fdemo-players%2Fdemo-igl.webp");
  });

  it("does not render a simultaneous four-card grid", () => {
    expect(html).not.toContain("sm:grid-cols-2");
    expect(html).not.toContain("lg:grid-cols-4");
    expect(html.match(/aria-label="Fictional showcase profile /g)).toHaveLength(1);
    expect(html).toContain('aria-label="Fictional showcase profile ARJUN"');
    expect(html).not.toContain('aria-label="Fictional showcase profile RAZOR"');
    expect(html).not.toContain("%2Fassets%2Fdemo-players%2Fdemo-assaulter.webp");
  });

  it("exposes accessible prev/next and pagination controls for all four players", () => {
    expect(html).toContain('aria-label="Previous fictional showcase profile"');
    expect(html).toContain('aria-label="Next fictional showcase profile"');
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

  it("keeps tournament discovery, player discovery and organiser entry CTAs", () => {
    expect(html).toContain("Explore tournaments");
    expect(html).toContain("Discover players");
    expect(html).toContain("Create an organiser workspace");
    expect(html).toContain('href="/tournaments"');
    expect(html).toContain('href="/players"');
    expect(html).toContain(
      "/signup?intent=organiser&amp;next=%2Fonboarding%2Forganiser",
    );
  });

  it("embeds the single-player carousel, not a four-up grid", () => {
    expect(html).toContain("ARJUN");
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).not.toContain("lg:grid-cols-4");
  });
});

describe("demo role copy (P25.1)", () => {
  it("uses the approved fictional handles and role labels for each slide", () => {
    expect(DEMO_SHOWCASE_PLAYERS.map((p) => [p.handle, p.roleLabel])).toEqual([
      ["ARJUN", "In-Game Leader"],
      ["RAZOR", "Entry Fragger"],
      ["FROST", "Sniper"],
      ["NOVA", "Support"],
    ]);
  });
});
