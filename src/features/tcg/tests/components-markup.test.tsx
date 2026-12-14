import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardBack } from "../components/card-back/card-back";
import { GameCard } from "../components/game-card/game-card";
import { IdentityCard } from "../components/identity-card/identity-card";
import { RarityComparisonStrip } from "../components/rarity-frame/rarity-frame";
import { CollectionCardThumbnail } from "../components/collection-card-thumbnail/collection-card-thumbnail";
import { GAME_CARD_FIXTURES } from "../fixtures/game-cards";
import { IDENTITY_CARD_FIXTURES } from "../fixtures/identity-cards";
import { TCG_MOCK_CAPTION } from "../domain/mock-caption";
import { FRAGIX_LOGO_SRC } from "@/components/brand/fragix-logo";

describe("TCG card component semantics", () => {
  it("renders identity without combat rail labels", () => {
    const html = renderToStaticMarkup(
      <IdentityCard card={IDENTITY_CARD_FIXTURES[0]!} />,
    );
    expect(html).toContain("Identity");
    expect(html).toContain("Aarav Kole");
    expect(html).toContain("@aarav_kole");
    expect(html).toContain(TCG_MOCK_CAPTION);
    expect(html).toContain('aria-label="Rarity: Common. Cosmetic only."');
    expect(html).not.toMatch(/>\s*ATK\s*</);
    expect(html).not.toMatch(/>\s*DEF\s*</);
    expect(html).not.toMatch(/>\s*HP\s*</);
    expect(html).toContain(FRAGIX_LOGO_SRC);
  });

  it("renders game card with placeholder combat labels when present", () => {
    const html = renderToStaticMarkup(
      <GameCard card={GAME_CARD_FIXTURES[0]!} />,
    );
    expect(html).toContain("Character");
    expect(html).toContain("ATK");
    expect(html).toContain("DEF");
    expect(html).toContain("HP");
    expect(html).toContain("Placeholder");
    expect(html).toContain(TCG_MOCK_CAPTION);
  });

  it("renders tactical game card without requiring all combat stats", () => {
    const tactical = GAME_CARD_FIXTURES.find((c) => c.cardType === "tactical");
    expect(tactical).toBeDefined();
    const html = renderToStaticMarkup(<GameCard card={tactical!} />);
    expect(html).toContain("Tactical");
    expect(html).toContain("Lane Break");
  });

  it("renders card back with accessible label", () => {
    const html = renderToStaticMarkup(<CardBack />);
    expect(html).toContain("FRAGIX TCG card back");
    expect(html).toContain(FRAGIX_LOGO_SRC);
  });

  it("renders rarity strip with text labels for all six tiers", () => {
    const html = renderToStaticMarkup(<RarityComparisonStrip />);
    expect(html).toContain("Common");
    expect(html).toContain("Uncommon");
    expect(html).toContain("Rare");
    expect(html).toContain("Epic");
    expect(html).toContain("Legendary");
    expect(html).toContain("Exclusive");
    expect(html).toContain("Not verification");
  });

  it("renders locked thumbnail state", () => {
    const html = renderToStaticMarkup(
      <CollectionCardThumbnail card={{ kind: "locked" }} />,
    );
    expect(html).toContain("Locked");
  });
});
