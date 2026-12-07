// Verified player spotlight — static markup + pure index helpers.
// No browser, no network, no fictional demo identities.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  SPOTLIGHT_ROTATE_MS,
  wrapSpotlightIndex,
  type SpotlightPlayer,
} from "@/config/player-spotlight";
import { ArenaHero } from "./arena-hero";
import { VerifiedPlayerSpotlightView } from "./verified-player-spotlight";

const onePlayer: SpotlightPlayer = {
  handle: "novaigl",
  display_name: "Nova",
  avatar_url: null,
  game_key: "bgmi",
  game_name: "BGMI",
  primary_role: "IGL",
  region_code: "india",
};

const twoPlayers: SpotlightPlayer[] = [
  onePlayer,
  {
    handle: "razorentry",
    display_name: "Razor",
    avatar_url: "https://cdn.example/avatars/razor.png",
    game_key: "bgmi",
    game_name: "BGMI",
    primary_role: "Assaulter",
    region_code: "asia",
  },
];

describe("wrapSpotlightIndex", () => {
  it("loops forward and backward", () => {
    expect(wrapSpotlightIndex(0, 1, 4)).toBe(1);
    expect(wrapSpotlightIndex(3, 1, 4)).toBe(0);
    expect(wrapSpotlightIndex(0, -1, 4)).toBe(3);
    expect(wrapSpotlightIndex(2, -1, 4)).toBe(1);
  });

  it("keeps rotate interval inside the 5–7 second product window", () => {
    expect(SPOTLIGHT_ROTATE_MS).toBeGreaterThanOrEqual(5_000);
    expect(SPOTLIGHT_ROTATE_MS).toBeLessThanOrEqual(7_000);
  });
});

describe("VerifiedPlayerSpotlightView — empty state", () => {
  const html = renderToStaticMarkup(<VerifiedPlayerSpotlightView players={[]} />);

  it("shows the designed empty CTA without fictional identities", () => {
    expect(html).toContain("Be the first player featured on FRAGIX.");
    expect(html).toContain("Create player profile");
    expect(html).toContain('href="/signup?intent=player"');
    expect(html).toContain('href="/players"');
    expect(html).not.toContain("ARJUN");
    expect(html).not.toContain("FICTIONAL");
    expect(html).not.toContain("demo-players");
    expect(html).not.toContain("Fictional showcase");
  });
});

describe("VerifiedPlayerSpotlightView — one player", () => {
  const html = renderToStaticMarkup(<VerifiedPlayerSpotlightView players={[onePlayer]} />);

  it("renders a single featured card with initials fallback and no carousel chrome", () => {
    expect(html).toContain("Nova");
    expect(html).toContain("@novaigl");
    expect(html).toContain("IGL");
    expect(html).toContain("Featured");
    expect(html).toContain("Ownership-reviewed registry player");
    expect(html).toContain('href="/players/novaigl"');
    expect(html).toContain("Avatar placeholder for Nova");
    expect(html).not.toContain("Previous featured player");
    expect(html).not.toContain("Pause slideshow");
    expect(html).not.toContain("demo-players");
  });
});

describe("VerifiedPlayerSpotlightView — multi player", () => {
  const html = renderToStaticMarkup(<VerifiedPlayerSpotlightView players={twoPlayers} />);

  it("exposes accessible carousel controls and starts on the first player only", () => {
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('aria-label="Previous featured player"');
    expect(html).toContain('aria-label="Next featured player"');
    expect(html).toContain("Pause slideshow");
    expect(html).toContain('aria-label="Show Nova"');
    expect(html).toContain('aria-label="Show Razor"');
    expect(html).toContain('aria-label="Featured player Nova"');
    expect(html).not.toContain('aria-label="Featured player Razor"');
    expect(html).toContain("Avatar placeholder for Nova");
    expect(html).not.toContain("cdn.example/avatars/razor.png");
  });
});

describe("VerifiedPlayerSpotlightView — approved photo", () => {
  it("renders the provided avatar URL when present", () => {
    const html = renderToStaticMarkup(
      <VerifiedPlayerSpotlightView players={[twoPlayers[1]!]} />,
    );
    expect(html).toContain("cdn.example/avatars/razor.png");
    expect(html).toContain('alt="Portrait of Razor"');
  });
});

describe("ArenaHero — CTAs preserved with spotlight slot", () => {
  const html = renderToStaticMarkup(<ArenaHero />);

  it("keeps discovery CTAs and defaults to the empty spotlight", () => {
    expect(html).toContain("Explore tournaments");
    expect(html).toContain("Discover players");
    expect(html).toContain("Join FRAGIX as a player");
    expect(html).toContain("Organise a tournament");
    expect(html).toContain("Be the first player featured on FRAGIX.");
    expect(html).not.toContain("ARJUN");
    expect(html).not.toContain("demo-players");
  });
});
