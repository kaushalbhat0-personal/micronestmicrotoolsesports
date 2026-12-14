import { describe, expect, it } from "vitest";
import {
  familyChipLabel,
  gameTypeChipLabel,
  isTcgCardFamily,
  isTcgGameCardType,
  TCG_CARD_FAMILIES,
  TCG_GAME_CARD_TYPES,
} from "../domain/card-family";
import { GAME_CARD_FIXTURES } from "../fixtures/game-cards";
import { IDENTITY_CARD_FIXTURES } from "../fixtures/identity-cards";

describe("TCG card family separation", () => {
  it("defines identity and game families only", () => {
    expect(TCG_CARD_FAMILIES).toEqual(["identity", "game"]);
    expect(isTcgCardFamily("identity")).toBe(true);
    expect(isTcgCardFamily("playable")).toBe(false);
  });

  it("defines four game card types", () => {
    expect(TCG_GAME_CARD_TYPES).toEqual([
      "character",
      "tactical",
      "support",
      "event",
    ]);
    expect(isTcgGameCardType("character")).toBe(true);
    expect(isTcgGameCardType("spell")).toBe(false);
  });

  it("labels chips distinctly", () => {
    expect(familyChipLabel("identity")).toBe("Identity");
    expect(familyChipLabel("game")).toBe("Game");
    expect(gameTypeChipLabel("tactical")).toBe("Tactical");
  });

  it("keeps fixture families on separate domain shapes", () => {
    for (const card of IDENTITY_CARD_FIXTURES) {
      expect(card.family).toBe("identity");
      expect("atk" in card).toBe(false);
      expect("cost" in card).toBe(false);
    }
    for (const card of GAME_CARD_FIXTURES) {
      expect(card.family).toBe("game");
      expect(typeof card.cost).toBe("number");
      expect(TCG_GAME_CARD_TYPES).toContain(card.cardType);
    }
  });
});
