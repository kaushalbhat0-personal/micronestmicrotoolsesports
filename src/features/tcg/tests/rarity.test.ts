import { describe, expect, it } from "vitest";
import {
  getRarityVisual,
  isTcgRarity,
  rarityLabel,
  TCG_RARITIES,
  TCG_RARITY_VISUALS,
} from "../domain/rarity";

describe("TCG rarity mapping", () => {
  it("exposes exactly six tiers", () => {
    expect(TCG_RARITIES).toEqual([
      "common",
      "uncommon",
      "rare",
      "epic",
      "legendary",
      "exclusive",
    ]);
  });

  it("maps every tier to a label, note, and CSS class", () => {
    for (const id of TCG_RARITIES) {
      const visual = getRarityVisual(id);
      expect(visual.id).toBe(id);
      expect(visual.label.length).toBeGreaterThan(0);
      expect(visual.note.length).toBeGreaterThan(0);
      expect(visual.className).toBe(`tcg-r-${id}`);
      expect(TCG_RARITY_VISUALS[id]).toEqual(visual);
      expect(rarityLabel(id)).toBe(visual.label);
    }
  });

  it("rejects unknown rarity strings", () => {
    expect(isTcgRarity("mythic")).toBe(false);
    expect(isTcgRarity("common")).toBe(true);
  });

  it("keeps rarity copy cosmetic (no verification / blockchain language in notes)", () => {
    const joined = TCG_RARITIES.map((id) => TCG_RARITY_VISUALS[id].note)
      .join(" ")
      .toLowerCase();
    expect(joined).not.toMatch(/verif/);
    expect(joined).not.toMatch(/blockchain|nft|wallet/);
    expect(joined).not.toMatch(/\bskill\b|\brank\b|\bmmr\b/);
  });
});
